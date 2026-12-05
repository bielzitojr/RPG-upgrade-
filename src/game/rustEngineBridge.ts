import {
  BIEL_SKILL_META,
  BIEL_SKILL_ORDER,
  MAX_EQUIPPED_SKILLS,
  createInitialBielSkillCooldowns,
  getEffectiveHeroSkillMeta,
  getHeroSkillMeta,
  isValidBielSkillId,
  sanitizeEquippedSkills,
  sanitizeUnlockedSkills,
} from './bielSkills.ts';
import { CHARACTERS, getCharacterForms } from './characters.ts';
import type {
  ActiveBuff,
  ArcaneOrb,
  BielAnnotationKind,
  BielAxiomZone,
  BielCorrelationKind,
  BielPortalPair,
  BielSkillCooldowns,
  BielSkillId,
  BielSkillRecastState,
  CharacterFormMeta,
  CharacterId,
  CharacterState,
  ChestState,
  CityBoxObstacle,
  CityBuffId,
  CityCircleObstacle,
  DropKind,
  EnemyKind,
  EnemyProjectile,
  EnemyState,
  EnemyTelegraph,
  FrancisColossusState,
  GameEvent,
  GameMode,
  GameSavePayload,
  GroundDrop,
  HudSnapshot,
  MartinsStrikeForm,
  NearbyChestHudInfo,
  NpcId,
  QuestStateMap,
  ReturnPoint,
  SaveSlotId,
  UpgradeKind,
  ZoneId,
} from './types.ts';

export const FRANCIS_PASSIVE_HP_BONUS = 50;
export const FRANCIS_PASSIVE_ARMOR = 0.4;
export const FRANCIS_MAX_GRANITE_STACKS = 5;
export const FRANCIS_COLOSSUS_DURATION = 12.0;
export const FRANCIS_EXHAUSTION_DURATION = 6.0;

export const MARTINS_MAX_CADENCE_STACKS = 5;
export const MARTINS_CADENCE_HOLD_DURATION = 4.0;
export const MARTINS_CADENCE_WHIFF_HOLD = 1.8;
export const MARTINS_CADENCE_DECAY_INTERVAL = 0.9;
export const MARTINS_GUARD_DURATION = 2.2;
export const MARTINS_GUARD_COUNTER_WINDOW = 3.0;
export const MARTINS_STEP_REACH_BONUS = 1.75;
export const MARTINS_STEP_REACH_DURATION = 4.0;
export const MARTINS_RODA_DURATION = 2.15;
export const MARTINS_RODA_STEP_INTERVAL = 0.26;

export const TAIGA_MAX_ESSENCE = 100;
export const TAIGA_ESSENCE_MELEE = 0.1;
export const TAIGA_ESSENCE_RANGED = 0.05;
export const TAIGA_ESSENCE_KILL = 0.25;
export const TAIGA_ESSENCE_BOSS_BONUS = 0.05;
export const TAIGA_Q_RECAST_WINDOW = 3.5;
export const TAIGA_GUARD_DURATION = 3.5;
export const TAIGA_GUARD_DR = 0.35;
export const TAIGA_HUNT_MARK_DURATION = 6.0;
export const TAIGA_ROAR_WINDUP_DURATION = 0.42;
export const TAIGA_ROAR_STUN_DURATION = 1.15;
export const TAIGA_LEAP_DURATION = 0.32;
export const TAIGA_LEAP_KILL_MARK_DURATION = 3.0;
export const TAIGA_PREDATOR_HASTE_DURATION = 4.0;
export const TAIGA_PREDATOR_HASTE_MULT = 1.35;
import {
  FOREST_ZONE_BOUNDS,
  getZoneFromCoords,
  resolveCityAndForestMovement,
  resolveSingleForestCollisions,
} from './forestZones.ts';
import {
  NPC_DEFINITIONS,
  NPC_INTERACT_RADIUS,
  NPC_ORDER,
  areAllQuestsCompleted,
  createInitialQuestMap,
  getNpcIdForZone,
  isZoneBossDefeated,
  resolveNpcQuestView,
  sanitizeQuestMap,
} from './quests.ts';
import {
  UPGRADE_META,
  UPGRADE_ORDER,
  buildUpgradeCosts,
  createInitialUpgrades,
  getUpgradeCost,
  sanitizeUpgrades,
} from './upgrades.ts';
import {
  ALTAR_COLLISION_CIRCLES,
  ALTAR_POS,
  ALTAR_RADIUS,
  BARRIER2_POS,
  BARRIER3_POS,
  BARRIER_POS,
  CITY_ALTAR_POS,
  CITY_ALTAR_RADIUS,
  CITY_COLLISION_BOXES,
  CITY_COLLISION_CIRCLES,
  CITY_GARDEN_TREES,
  CITY_HOUSE_SPECS,
  CITY_LAMP_COORDS,
  CITY_STALL_SPECS,
  SEWER_BOUNDS,
  WORLD_CHEST_SPECS,
  pointHitsStaticObstacle,
  resolveCityCollisions,
  resolveSewerStaticCollisions,
  resolveTaigaLeapTrajectory,
  resolveZone1ActorObstacles,
  resolveZone2ActorObstacles,
  resolveZone3ActorObstacles,
} from './worldObstacles.ts';
import type {
  CityBuildingKind,
  CityStallTheme,
} from './worldObstacles.ts';

export {
  UPGRADE_META,
  UPGRADE_ORDER,
  ALTAR_POS,
  ALTAR_RADIUS,
  CITY_ALTAR_POS,
  CITY_ALTAR_RADIUS,
  BARRIER_POS,
  BARRIER2_POS,
  BARRIER3_POS,
  CITY_HOUSE_SPECS,
  CITY_GARDEN_TREES,
  CITY_STALL_SPECS,
  CITY_COLLISION_BOXES,
  CITY_LAMP_COORDS,
  ALTAR_COLLISION_CIRCLES,
  CITY_COLLISION_CIRCLES,
  resolveCityCollisions,
};
export type {
  CityBoxObstacle,
  CityCircleObstacle,
  CityBuildingKind,
  CityStallTheme,
};

export const ZONE2_UNLOCK_COST = 160;
export const ZONE3_UNLOCK_COST = 360;
export const ZONE4_UNLOCK_COST = 650;
export const RETURN_SKILL_COOLDOWN = 6.0;
export const BASE_DASH_COOLDOWN = 3.6;

export const CITY_BUFF_META: Record<
  CityBuffId,
  { label: string; description: string; duration: number }
> = {
  taverna: {
    label: 'Vigor da Taverna',
    description: '+15% Dano · +12% Velocidade',
    duration: 90,
  },
  padaria: {
    label: 'Pão Quente',
    description: '+1.5 Vida/s',
    duration: 60,
  },
  arcano: {
    label: 'Elixir Arcano',
    description: '-20% Recarga · +12% Crítico',
    duration: 90,
  },
  fonte: {
    label: 'Bênção da Fonte',
    description: '+25% Ouro · +15% Sorte',
    duration: 120,
  },
  templo: {
    label: 'Proteção Sagrada',
    description: '-15% Dano recebido',
    duration: 75,
  },
};

export const DROP_META: Record<
  DropKind,
  { label: string; gold: number; color: number }
> = {
  EssenciaVerde: { label: 'Essência Verde', gold: 5, color: 0x34d399 },
  LascaQuartzo: { label: 'Lasca de Quartzo', gold: 10, color: 0xfbbf24 },
  CristalEtereo: { label: 'Cristal Etéreo', gold: 22, color: 0xc084fc },
  NucleoArcano: { label: 'Núcleo Arcano', gold: 45, color: 0x38bdf8 },
};

export function getEnemyDisplayName(kind: EnemyKind): string {
  switch (kind) {
    case 'TitaClareira':
      return 'Titã da Clareira';
    case 'SenhorObsidiana':
      return 'Senhor de Obsidiana';
    case 'SlimeMusgo':
      return 'Slime de Musgo';
    case 'GolemBroto':
      return 'Golem Broto';
    case 'EspectroAmetista':
      return 'Espectro de Ametista';
    case 'GuardiaoObsidiana':
      return 'Guardião de Obsidiana';
    case 'AranhaAbissal':
      return 'Aranha Abissal';
    case 'SentinelaRunica':
      return 'Sentinela Rúnica';
    case 'ColossoCarmesim':
      return 'Colosso Carmesim';
    case 'MonarcaAbissal':
      return 'Monarca Abissal';
  }
}

export function toRomanNumeral(num: number): string {
  const n = Math.max(1, Math.min(10, Math.round(num)));
  const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  return romans[n - 1] ?? String(n);
}

export function getBossHudTitle(enemy: Pick<EnemyState, 'kind' | 'customName' | 'ascensionTier'>): string {
  const base = enemy.customName ?? getEnemyDisplayName(enemy.kind);
  if ((enemy.ascensionTier ?? 0) > 0) {
    return `${base} · Ascendido ${toRomanNumeral(enemy.ascensionTier!)}`;
  }
  return base;
}

export class RustMirroredGameWorld {
  public mode: GameMode = 'solo';
  public devTestMode = false;
  public devInvincible = false;
  public devEnemiesPassive = false;
  public biel: CharacterState;
  public orbs: ArcaneOrb[] = [];
  public enemies: EnemyState[] = [];
  public enemyTelegraphs: EnemyTelegraph[] = [];
  public enemyProjectiles: EnemyProjectile[] = [];
  public drops: GroundDrop[] = [];
  public chests: ChestState[] = [];
  public zone1BossDefeated = false;
  public zone2BossDefeated = false;
  public zone3BossDefeated = false;
  public zone2Unlocked = false;
  public zone3Unlocked = false;
  public zone4Unlocked = false;
  public totalKills = 0;
  public totalGoldEarned = 0;
  public quests: QuestStateMap = createInitialQuestMap();
  public events: GameEvent[] = [];
  public isNight = false;
  public endgameBossTier = 0;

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
  public bielPortals: BielPortalPair[] = [];
  public bielAxiomZones: BielAxiomZone[] = [];
  private playerPortalCooldown = 0;
  private preSewerPos = { x: 8.6, z: -206.6 };
  private devRespawnQueue: Array<{
    kind: EnemyKind;
    zone: ZoneId;
    homeX: number;
    homeZ: number;
    timer: number;
  }> = [];
  private stoneRainZones: Array<{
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
  private francisTectonicDash: {
    timer: number;
    vx: number;
    vz: number;
    yaw: number;
    hitIds: number[];
    dmg: number;
  } | null = null;
  private francisColossusDashHitIds: number[] = [];
  private martinsCapoeira: {
    nextStep: 2 | 3;
    timer: number;
    accelerated: boolean;
    yaw: number;
    hitCounts: Record<number, number>;
    bonusGranted: boolean;
    inSewer?: boolean;
  } | null = null;
  private martinsRoda: {
    timer: number;
    duration: number;
    stepTimer: number;
    stepIndex: number;
    empowered: boolean;
    yaw: number;
    targetDx: number;
    targetDz: number;
    inSewer?: boolean;
  } | null = null;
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
  private taigaHitMarks = new Map<number, number>();
  private taigaLeapMarks = new Map<number, { ttl: number; castId: number }>();
  private taigaRefundedLeapCastIds = new Set<number>();
  private taigaFlameDash: {
    timer: number;
    vx: number;
    vz: number;
    yaw: number;
    hitIds: number[];
    dmg: number;
    trailTimer: number;
    anyHit: boolean;
    inSewer?: boolean;
  } | null = null;
  private taigaTigerQPending: {
    timer: number;
    yaw: number;
    firstHitIds: number[];
    dmg: number;
    reach: number;
    inSewer?: boolean;
  } | null = null;
  private taigaRoarPending: {
    timer: number;
    duration: number;
    radius: number;
    dmg: number;
    durMult: number;
    inSewer?: boolean;
  } | null = null;
  private taigaLeap: {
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
  } | null = null;
  private taigaPredatorExec: {
    targetId: number;
    phase: 'pursuit' | 'slashes' | 'bite';
    timer: number;
    slashesLeft: number;
    slashTimer: number;
    dmg: number;
    yaw: number;
    durMult: number;
    inSewer?: boolean;
  } | null = null;
  private rngState = 0x5eedb1e1;

  constructor(character: CharacterId = 'biel', skipDefaultSpawns = false) {
    const profile = CHARACTERS[character];
    const initialMaxHp =
      profile.baseHp + (character === 'francis' ? FRANCIS_PASSIVE_HP_BONUS : 0);
    this.biel = {
      character,
      x: -10.0,
      z: 10.0,
      yaw: 0,
      hp: initialMaxHp,
      maxHp: initialMaxHp,
      speed: profile.baseSpeed,
      damage: profile.baseDamage,
      fireRate: profile.baseFireRate,
      maxCarry: profile.baseCarry,
      attackCooldown: 0,
      castAnimTimer: 0,
      hurtFlash: 0,
      returnCooldown: 0,
      bielSkillCooldowns: createInitialBielSkillCooldowns(),
      unlockedSkills: [],
      equippedSkills: [],
      gold: 0,
      carriedDrops: [],
      upgrades: createInitialUpgrades(),
      returnPoint: 'clareira',
      shield: 0,
      maxShield: 0,
      shieldRegenDelay: 0,
      velX: 0,
      velZ: 0,
      dodgeCooldown: 0,
      dashCooldown: 0,
      dashTimer: 0,
      dashVx: 0,
      dashVz: 0,
      reviveReady: false,
      invulnTimer: 0,
      auraTimer: 0,
      summonTimer: 0,
      comboStep: 0,
      comboResetTimer: 0,
      inSewer: false,
      activeBuffs: [],
      francisGraniteStacks: 0,
      francisMountainSkinTimer: 0,
      francisMountainShield: 0,
      francisExhaustionTimer: 0,
      francisColossus: null,
      martinsCadenceStacks: 0,
      martinsCadenceTimer: 0,
      martinsLastStrikeForm: 'soco',
      martinsStepReachBuffTimer: 0,
      martinsGuardTimer: 0,
      martinsGuardBlocked: false,
      martinsGuardCounterTimer: 0,
      martinsCapoeiraStep: 0,
      martinsUltTimer: 0,
      martinsUltEmpowered: false,
      taigaEssence: 0,
      taigaTigerForm: false,
      taigaQRecastTimer: 0,
      taigaGuardTimer: 0,
      taigaGuardShield: 0,
      taigaGuardStoredEnergy: 0,
      taigaRoarWindupTimer: 0,
      taigaPredatorHasteTimer: 0,
      taigaPredatorExecActive: false,
      taigaLeapActive: false,
    };

    this.initChests();

    if (!skipDefaultSpawns) {
      for (let i = 0; i < 6; i++) {
        this.spawnEnemy(1);
      }
      this.spawnBoss(1);
      for (let i = 0; i < 8; i++) {
        this.spawnEnemy(2);
      }
      this.spawnBoss(2);
      for (let i = 0; i < 11; i++) {
        this.spawnEnemy(3);
      }
      this.spawnBoss(3);
      // Florestas 5, 6, 7 e Esgoto da Cidade
      for (let i = 0; i < 5; i++) this.spawnEnemy(5);
      this.spawnBoss(5);
      for (let i = 0; i < 6; i++) this.spawnEnemy(6);
      this.spawnBoss(6);
      for (let i = 0; i < 5; i++) this.spawnEnemy(7);
      this.spawnBoss(7);
      for (let i = 0; i < 4; i++) this.spawnSewerEnemy();
      this.spawnSewerBoss();
    }
  }

  private initChests(): void {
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
  }

  public static createDevTest(
    character: CharacterId = 'biel',
  ): RustMirroredGameWorld {
    const world = new RustMirroredGameWorld(character, true);
    world.mode = 'devtest';
    world.devTestMode = true;
    world.devInvincible = true;
    world.devEnemiesPassive = true;
    world.zone1BossDefeated = true;
    world.zone2BossDefeated = true;
    world.zone3BossDefeated = true;
    world.zone2Unlocked = true;
    world.zone3Unlocked = true;
    world.zone4Unlocked = true;
    world.biel.x = 0;
    world.biel.z = 4.0;
    world.biel.yaw = Math.PI;
    world.biel.gold = 5000;
    world.resetDevEnemyQueue();
    return world;
  }

  private getDevEnemyStats(kind: EnemyKind): {
    isBoss: boolean;
    zone: ZoneId;
    hp: number;
    speed: number;
    radius: number;
    contactDamage: number;
  } {
    switch (kind) {
      case 'SlimeMusgo':
        return { isBoss: false, zone: 1, hp: 75, speed: 2.3, radius: 0.72, contactDamage: 9 };
      case 'GolemBroto':
        return { isBoss: false, zone: 1, hp: 155, speed: 1.75, radius: 0.95, contactDamage: 15 };
      case 'TitaClareira':
        return { isBoss: true, zone: 1, hp: 680, speed: 2.05, radius: 1.65, contactDamage: 22 };
      case 'EspectroAmetista':
        return { isBoss: false, zone: 2, hp: 320, speed: 3.1, radius: 0.85, contactDamage: 22 };
      case 'GuardiaoObsidiana':
        return { isBoss: false, zone: 2, hp: 580, speed: 2.0, radius: 1.15, contactDamage: 34 };
      case 'SenhorObsidiana':
        return { isBoss: true, zone: 2, hp: 1650, speed: 2.35, radius: 1.85, contactDamage: 42 };
      case 'AranhaAbissal':
        return { isBoss: false, zone: 3, hp: 450, speed: 3.55, radius: 0.85, contactDamage: 27 };
      case 'SentinelaRunica':
        return { isBoss: false, zone: 3, hp: 640, speed: 2.65, radius: 0.95, contactDamage: 36 };
      case 'ColossoCarmesim':
        return { isBoss: false, zone: 3, hp: 1120, speed: 1.95, radius: 1.22, contactDamage: 50 };
      case 'MonarcaAbissal':
        return { isBoss: true, zone: 3, hp: 3200, speed: 2.55, radius: 1.95, contactDamage: 64 };
    }
  }

  private spawnDevSlot(kind: EnemyKind, homeX: number, homeZ: number): void {
    const stats = this.getDevEnemyStats(kind);
    this.enemies.push({
      id: this.allocId(),
      kind,
      isBoss: stats.isBoss,
      zone: stats.zone,
      x: homeX,
      z: homeZ,
      yaw: 0,
      hp: stats.hp,
      maxHp: stats.hp,
      speed: stats.speed,
      radius: stats.radius,
      contactDamage: stats.contactDamage,
      attackTimer: 0,
      hitFlash: 0,
      homeX,
      homeZ,
    });
  }

  public resetDevEnemyQueue(): void {
    if (!this.devTestMode) return;
    this.enemies = [];
    this.orbs = [];
    this.drops = [];
    this.devRespawnQueue = [];

    // Parte 1: Clareira (fila em z = -8)
    this.spawnDevSlot('SlimeMusgo', -6.5, -8.0);
    this.spawnDevSlot('GolemBroto', 0.0, -8.0);
    this.spawnDevSlot('TitaClareira', 6.5, -8.0);

    // Parte 2: Ruínas (fila em z = -56)
    this.spawnDevSlot('EspectroAmetista', -7.5, -56.0);
    this.spawnDevSlot('GuardiaoObsidiana', 0.0, -56.0);
    this.spawnDevSlot('SenhorObsidiana', 7.5, -56.0);

    // Parte 3: Cidadela Abissal (fila em z = -134)
    this.spawnDevSlot('AranhaAbissal', -10.5, -134.0);
    this.spawnDevSlot('SentinelaRunica', -3.5, -134.0);
    this.spawnDevSlot('ColossoCarmesim', 3.5, -134.0);
    this.spawnDevSlot('MonarcaAbissal', 10.5, -134.0);
  }

  public teleportToZone(zone: ZoneId): { fromX: number; fromZ: number; toX: number; toZ: number } {
    if (this.biel.francisColossus?.active) {
      this.recallFrancisColossus(false, true);
    }
    this.francisTectonicDash = null;
    this.clearMartinsTransientStates();
    this.clearTaigaTransientStates();
    const fromX = this.biel.x;
    const fromZ = this.biel.z;
    let toX = 0;
    let toZ = 4.0;
    let toYaw = Math.PI;
    if (zone === 5 || zone === 6 || zone === 7) {
      const fb = FOREST_ZONE_BOUNDS[zone];
      toX = fb.teleportX;
      toZ = fb.teleportZ;
      toYaw = fb.teleportYaw;
    } else if (zone === 2) {
      toZ = -43.0;
    } else if (zone === 3) {
      toZ = -121.0;
    } else if (zone === 4) {
      toZ = -206.0;
    }
    this.biel.inSewer = false;
    this.biel.x = toX;
    this.biel.z = toZ;
    this.biel.yaw = toYaw;
    this.biel.dashTimer = 0;
    this.orbs = [];
    this.events.push({
      type: 'ReturnUsed',
      fromX,
      fromZ,
      toX,
      toZ,
    });
    return { fromX, fromZ, toX, toZ };
  }

  public enterSewer(): { x: number; z: number; yaw: number } {
    if (this.biel.francisColossus?.active) {
      this.recallFrancisColossus(false, true);
    }
    this.francisTectonicDash = null;
    this.clearMartinsTransientStates();
    this.clearTaigaTransientStates();
    if (!this.biel.inSewer) {
      this.preSewerPos = { x: this.biel.x, z: this.biel.z };
    }
    this.biel.inSewer = true;
    this.biel.x = SEWER_BOUNDS.spawnX;
    this.biel.z = SEWER_BOUNDS.spawnZ;
    this.biel.yaw = SEWER_BOUNDS.spawnYaw;
    this.biel.velX = 0;
    this.biel.velZ = 0;
    this.biel.dashTimer = 0;
    return { x: this.biel.x, z: this.biel.z, yaw: this.biel.yaw };
  }

  public exitSewer(): { x: number; z: number; yaw: number } {
    if (this.biel.francisColossus?.active) {
      this.recallFrancisColossus(false, true);
    }
    this.francisTectonicDash = null;
    this.clearMartinsTransientStates();
    this.clearTaigaTransientStates();
    this.biel.inSewer = false;
    const [cx, cz] = resolveCityCollisions(
      this.preSewerPos.x,
      this.preSewerPos.z,
    );
    this.biel.x = cx;
    this.biel.z = cz;
    this.biel.yaw = 0;
    this.biel.velX = 0;
    this.biel.velZ = 0;
    this.biel.dashTimer = 0;
    return { x: this.biel.x, z: this.biel.z, yaw: this.biel.yaw };
  }

  public addDevGold(amount = 1000): void {
    this.biel.gold = Math.max(0, this.biel.gold + amount);
  }

  public healDevFull(): void {
    this.biel.hp = this.biel.maxHp;
    if (this.biel.francisColossus?.active) {
      this.biel.francisColossus.hp = this.biel.francisColossus.maxHp;
    }
  }

  public toggleDevInvincible(): boolean {
    this.devInvincible = !this.devInvincible;
    if (this.devInvincible) {
      this.biel.hp = this.biel.maxHp;
      if (this.biel.francisColossus?.active) {
        this.biel.francisColossus.hp = this.biel.francisColossus.maxHp;
      }
    }
    return this.devInvincible;
  }

  public toggleDevEnemiesPassive(): boolean {
    this.devEnemiesPassive = !this.devEnemiesPassive;
    if (this.devEnemiesPassive) {
      for (const enemy of this.enemies) {
        enemy.x = enemy.homeX;
        enemy.z = enemy.homeZ;
        enemy.yaw = 0;
      }
    }
    return this.devEnemiesPassive;
  }

  public switchDevCharacter(character: CharacterId): boolean {
    if (!this.devTestMode) return false;
    const profile = CHARACTERS[character];
    if (!profile) return false;

    if (this.biel.francisColossus?.active) {
      this.recallFrancisColossus(false, true);
    }
    this.francisTectonicDash = null;
    this.francisColossusDashHitIds = [];

    const prevMaxHp = Math.max(1, this.biel.maxHp);
    const upgrades = this.biel.upgrades;
    let bonusDamage = 0;
    for (let lvl = 1; lvl <= upgrades.poderArcano; lvl++) {
      bonusDamage += 5 + Math.floor(lvl * 0.8);
    }

    const newMaxHp =
      profile.baseHp +
      upgrades.vitalidade * 20 +
      (character === 'francis' ? FRANCIS_PASSIVE_HP_BONUS : 0);
    const newSpeed = profile.baseSpeed + upgrades.agilidade * 0.45;
    const newDamage = profile.baseDamage + bonusDamage;
    const newFireRate = profile.baseFireRate + upgrades.cadencia * 0.25;
    const newMaxCarry = profile.baseCarry + upgrades.mochila * 2;
    const newMaxShield = upgrades.escudo * 18;

    this.biel.character = character;
    this.biel.maxHp = newMaxHp;
    this.biel.hp = this.devInvincible
      ? newMaxHp
      : Math.max(1, Math.min(newMaxHp, Math.round((this.biel.hp / prevMaxHp) * newMaxHp)));
    this.biel.speed = newSpeed;
    this.biel.damage = newDamage;
    this.biel.fireRate = newFireRate;
    this.biel.maxCarry = newMaxCarry;
    this.biel.maxShield = newMaxShield;
    this.biel.shield = Math.min(newMaxShield, this.biel.shield ?? 0);
    this.biel.attackCooldown = 0;
    this.biel.castAnimTimer = 0;
    this.biel.comboStep = 0;
    this.biel.comboResetTimer = 0;
    this.biel.francisGraniteStacks = 0;
    this.biel.francisMountainSkinTimer = 0;
    this.biel.francisMountainShield = 0;
    this.biel.francisExhaustionTimer = 0;
    this.biel.francisColossus = null;
    this.clearMartinsTransientStates(true);
    this.clearTaigaTransientStates(true);
    this.orbs = [];
    this.bielPortals = [];
    this.bielAxiomZones = [];
    this.playerPortalCooldown = 0;
    for (const enemy of this.enemies) {
      delete enemy.bielAnnotations;
      delete enemy.bielTemporalMark;
      delete enemy.rootTimer;
      delete enemy.suspendTimer;
      delete enemy.stunTimer;
      delete enemy.taigaHuntMarkTimer;
      delete enemy.taigaHuntMarkOwnerId;
      delete enemy.portalCooldown;
    }
    return true;
  }

  public getActiveCharacterFormMeta(): CharacterFormMeta {
    const forms = getCharacterForms(this.biel.character);
    if (this.biel.character === 'taiga' && forms.length >= 2) {
      return this.biel.taigaTigerForm ? forms[1] : forms[0];
    }
    return forms[0];
  }

  public switchDevCharacterForm(formId: string): boolean {
    if (!this.devTestMode) return false;
    const forms = getCharacterForms(this.biel.character);
    if (forms.length <= 1) return false;
    const target = forms.find((f) => f.id === formId);
    if (!target) return false;

    if (this.biel.character === 'taiga') {
      const wantTiger = target.id === 'tigre';
      if (Boolean(this.biel.taigaTigerForm) === wantTiger) {
        return true;
      }
      this.clearTaigaTransientStates(false);
      this.biel.taigaTigerForm = wantTiger;
      this.biel.taigaEssence = wantTiger ? 100 : 0;
      this.biel.attackCooldown = 0;
      this.biel.castAnimTimer = 0;
      this.biel.comboStep = 0;
      this.biel.comboResetTimer = 0;
      return true;
    }

    return false;
  }

  public isNearAltar(x = this.biel.x, z = this.biel.z): boolean {
    return (
      Math.hypot(x - ALTAR_POS.x, z - ALTAR_POS.z) <= ALTAR_RADIUS + 1.2
    );
  }

  public isNearCityAltar(x = this.biel.x, z = this.biel.z): boolean {
    return (
      Math.hypot(x - CITY_ALTAR_POS.x, z - CITY_ALTAR_POS.z) <=
      CITY_ALTAR_RADIUS + 1.4
    );
  }

  public isNearUpgradeLocation(x = this.biel.x, z = this.biel.z): boolean {
    return this.isNearAltar(x, z) || this.isNearCityAltar(x, z);
  }

  public exportSaveSnapshot(
    slotId: SaveSlotId,
    slotName: string,
  ): GameSavePayload {
    const currentZone = getZoneFromCoords(this.biel.x, this.biel.z);
    const unlockedSkills = sanitizeUnlockedSkills(this.biel.unlockedSkills);
    const equippedSkills = sanitizeEquippedSkills(
      this.biel.equippedSkills,
      unlockedSkills,
    );
    const col = this.biel.francisColossus;
    const fullMaxHp =
      col?.active && col.transferredMaxHp
        ? Math.max(10, Math.round(this.biel.maxHp + col.transferredMaxHp))
        : Math.max(10, Math.round(this.biel.maxHp));
    const savedHp =
      col?.active && col.transferredMaxHp
        ? Math.max(
            1,
            Math.min(
              fullMaxHp,
              Math.round((this.biel.hp / Math.max(1, this.biel.maxHp)) * fullMaxHp),
            ),
          )
        : Math.max(1, Math.round(this.biel.hp));
    return {
      slotId,
      slotName: slotName.trim().slice(0, 40) || CHARACTERS[this.biel.character].name,
      character: this.biel.character,
      zone: currentZone,
      x: Number(this.biel.x.toFixed(3)),
      z: Number(this.biel.z.toFixed(3)),
      yaw: Number(this.biel.yaw.toFixed(4)),
      hp: savedHp,
      maxHp: fullMaxHp,
      speed: Number(this.biel.speed.toFixed(2)),
      damage: Number(this.biel.damage.toFixed(2)),
      fireRate: Number(this.biel.fireRate.toFixed(2)),
      maxCarry: Math.max(1, Math.round(this.biel.maxCarry)),
      gold: Math.max(0, Math.round(this.biel.gold)),
      carriedDrops: [...this.biel.carriedDrops].slice(0, this.biel.maxCarry),
      upgrades: sanitizeUpgrades(this.biel.upgrades),
      unlockedSkills,
      equippedSkills,
      zone1BossDefeated: Boolean(this.zone1BossDefeated),
      zone2BossDefeated: Boolean(this.zone2BossDefeated),
      zone3BossDefeated: Boolean(this.zone3BossDefeated),
      zone2Unlocked: Boolean(this.zone2Unlocked),
      zone3Unlocked: Boolean(this.zone3Unlocked),
      zone4Unlocked: Boolean(this.zone4Unlocked),
      returnPoint: this.biel.returnPoint,
      totalKills: Math.max(0, Math.round(this.totalKills)),
      totalGoldEarned: Math.max(0, Math.round(this.totalGoldEarned)),
      quests: sanitizeQuestMap(this.quests),
    };
  }

  public static fromSaveSnapshot(save: GameSavePayload): RustMirroredGameWorld {
    const world = new RustMirroredGameWorld(save.character);
    const maxCarry = Math.max(1, Math.round(save.maxCarry));
    const cleanUpgrades = sanitizeUpgrades(save.upgrades);
    const minExpectedMaxHp =
      CHARACTERS[save.character].baseHp +
      cleanUpgrades.vitalidade * 20 +
      (save.character === 'francis' ? FRANCIS_PASSIVE_HP_BONUS : 0);
    const maxHp = Math.max(minExpectedMaxHp, Number(save.maxHp));
    const unlockedSkills = sanitizeUnlockedSkills(save.unlockedSkills);
    const equippedSkills = sanitizeEquippedSkills(
      save.equippedSkills,
      unlockedSkills,
    );
    world.biel.x = Math.max(-135.0, Math.min(135.0, Number(save.x)));
    world.biel.z = Math.max(-374.5, Math.min(20.5, Number(save.z)));
    world.biel.yaw = Number(save.yaw) || 0;
    world.biel.maxHp = maxHp;
    world.biel.hp = Math.max(1, Math.min(maxHp, Number(save.hp)));
    world.biel.speed = Math.max(1, Number(save.speed));
    world.biel.damage = Math.max(1, Number(save.damage));
    world.biel.fireRate = Math.max(0.2, Number(save.fireRate));
    world.biel.maxCarry = maxCarry;
    world.biel.gold = Math.max(0, Math.round(save.gold));
    world.biel.carriedDrops = [...save.carriedDrops].slice(0, maxCarry);
    world.biel.upgrades = cleanUpgrades;
    world.biel.unlockedSkills = unlockedSkills;
    world.biel.equippedSkills = equippedSkills;
    world.biel.maxShield = cleanUpgrades.escudo * 18;
    world.biel.shield = world.biel.maxShield;
    world.biel.shieldRegenDelay = 0;
    world.biel.velX = 0;
    world.biel.velZ = 0;
    world.biel.dodgeCooldown = 0;
    world.biel.reviveReady = cleanUpgrades.ressurgimento > 0;
    world.biel.invulnTimer = 0;
    world.biel.auraTimer = 0;
    world.biel.summonTimer = 0;
    world.biel.attackCooldown = 0;
    world.biel.castAnimTimer = 0;
    world.biel.hurtFlash = 0;
    world.biel.returnCooldown = 0;
    world.biel.dashCooldown = 0;
    world.biel.dashTimer = 0;
    world.biel.dashVx = 0;
    world.biel.dashVz = 0;
    world.biel.inSewer = false;
    world.biel.comboStep = 0;
    world.biel.comboResetTimer = 0;
    world.biel.activeBuffs = [];
    world.biel.francisGraniteStacks = 0;
    world.biel.francisMountainSkinTimer = 0;
    world.biel.francisMountainShield = 0;
    world.biel.francisExhaustionTimer = 0;
    world.biel.francisColossus = null;
    world.francisTectonicDash = null;
    world.biel.martinsCadenceStacks = 0;
    world.biel.martinsCadenceTimer = 0;
    world.biel.martinsLastStrikeForm = 'soco';
    world.biel.martinsStepReachBuffTimer = 0;
    world.biel.martinsGuardTimer = 0;
    world.biel.martinsGuardBlocked = false;
    world.biel.martinsGuardCounterTimer = 0;
    world.biel.martinsCapoeiraStep = 0;
    world.biel.martinsUltTimer = 0;
    world.biel.martinsUltEmpowered = false;
    world.biel.taigaEssence = 0;
    world.biel.taigaTigerForm = false;
    world.biel.taigaQRecastTimer = 0;
    world.biel.taigaGuardTimer = 0;
    world.biel.taigaGuardShield = 0;
    world.biel.taigaGuardStoredEnergy = 0;
    world.biel.taigaRoarWindupTimer = 0;
    world.biel.taigaPredatorHasteTimer = 0;
    world.biel.taigaPredatorExecActive = false;
    world.biel.taigaLeapActive = false;
    world.biel.returnPoint = save.returnPoint === 'cidade' ? 'cidade' : 'clareira';
    world.zone1BossDefeated = Boolean(save.zone1BossDefeated);
    world.zone2BossDefeated = Boolean(save.zone2BossDefeated);
    world.zone3BossDefeated = Boolean(save.zone3BossDefeated);
    world.zone4Unlocked = Boolean(save.zone4Unlocked || save.zone >= 4);
    world.zone3Unlocked = Boolean(
      save.zone3Unlocked || save.zone === 3 || world.zone4Unlocked,
    );
    world.zone2Unlocked = Boolean(
      save.zone2Unlocked || save.zone === 2 || world.zone3Unlocked,
    );
    world.totalKills = Math.max(0, Math.round(save.totalKills));
    world.totalGoldEarned = Math.max(0, Math.round(save.totalGoldEarned));
    world.quests = sanitizeQuestMap(save.quests);
    world.enemyTelegraphs = [];
    world.enemyProjectiles = [];
    world.endgameBossTier = areAllQuestsCompleted(world.quests) ? 1 : 0;

    if (world.zone1BossDefeated) {
      world.enemies = world.enemies.filter(
        (e) => !(e.kind === 'TitaClareira' && !e.customName && !e.inSewer),
      );
    }
    if (world.zone2BossDefeated) {
      world.enemies = world.enemies.filter(
        (e) => !(e.kind === 'SenhorObsidiana' && !e.customName && !e.inSewer),
      );
    }
    if (world.zone3BossDefeated) {
      world.enemies = world.enemies.filter(
        (e) => !(e.kind === 'MonarcaAbissal' && !e.customName && !e.inSewer),
      );
    }
    return world;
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

  public setDayNightState(isNight: boolean): void {
    this.isNight = isNight;
  }

  public isEndgameUnlocked(): boolean {
    return areAllQuestsCompleted(this.quests);
  }

  private hasBuff(id: CityBuffId): boolean {
    return Boolean(
      this.biel.activeBuffs?.some((b) => b.id === id && b.remaining > 0),
    );
  }

  private getEffectiveBaseDamage(): number {
    return this.biel.damage * (this.hasBuff('taverna') ? 1.15 : 1.0);
  }

  private clearMartinsTransientStates(resetStacks = false): void {
    this.martinsCapoeira = null;
    this.martinsRoda = null;
    this.biel.martinsCapoeiraStep = 0;
    this.biel.martinsUltTimer = 0;
    this.biel.martinsUltEmpowered = false;
    this.biel.martinsGuardTimer = 0;
    this.biel.martinsGuardBlocked = false;
    this.biel.martinsGuardCounterTimer = 0;
    this.biel.martinsStepReachBuffTimer = 0;
    if (resetStacks) {
      this.biel.martinsCadenceStacks = 0;
      this.biel.martinsCadenceTimer = 0;
      this.biel.martinsLastStrikeForm = 'soco';
    }
  }

  private clearTaigaTransientStates(resetTransformation = false): void {
    this.taigaFlameDash = null;
    this.taigaTigerQPending = null;
    this.taigaRoarPending = null;
    this.taigaLeap = null;
    this.taigaPredatorExec = null;
    this.biel.taigaQRecastTimer = 0;
    this.biel.taigaGuardTimer = 0;
    this.biel.taigaGuardShield = 0;
    this.biel.taigaGuardStoredEnergy = 0;
    this.biel.taigaRoarWindupTimer = 0;
    this.biel.taigaPredatorHasteTimer = 0;
    this.biel.taigaPredatorExecActive = false;
    this.biel.taigaLeapActive = false;
    if (resetTransformation) {
      this.biel.taigaEssence = 0;
      this.biel.taigaTigerForm = false;
      this.taigaFireZones = [];
      this.taigaHitMarks.clear();
      this.taigaLeapMarks.clear();
      this.taigaRefundedLeapCastIds.clear();
    }
  }

  private getEffectiveSpeed(): number {
    const u = this.biel.upgrades;
    const formSpeedMult = this.getActiveCharacterFormMeta().speedMultiplier;
    const base =
      this.biel.speed *
      formSpeedMult *
      (1 + Math.min(0.25, u.aceleracao * 0.02)) *
      (this.hasBuff('taverna') ? 1.12 : 1.0);
    // Pele da Montanha (W): impede redução de velocidade por lentidão abaixo de 85%
    if (this.biel.character === 'francis' && (this.biel.francisMountainSkinTimer ?? 0) > 0) {
      return Math.max(base, base * 0.85);
    }
    if (this.biel.character === 'martins' && this.martinsRoda) {
      return base * 1.15;
    }
    if (this.biel.character === 'martins' && (this.biel.martinsGuardTimer ?? 0) > 0) {
      return base * 0.86;
    }
    if (this.biel.character === 'taiga') {
      if ((this.biel.taigaRoarWindupTimer ?? 0) > 0) {
        return base * 0.78;
      }
      if ((this.biel.taigaPredatorHasteTimer ?? 0) > 0) {
        return base * TAIGA_PREDATOR_HASTE_MULT;
      }
    }
    return base;
  }

  private getColossusEffectiveSpeed(): number {
    const base = Math.max(5.2, this.getEffectiveSpeed() * 0.94);
    const col = this.biel.francisColossus;
    if (col?.active && (col.fortalezaTimer ?? 0) > 0) {
      return base * 0.7;
    }
    return base;
  }

  private getEffectiveCdrScale(): number {
    const baseCdr = Math.max(
      0.35,
      Math.pow(0.92, this.biel.upgrades.reducaoDeRecarga),
    );
    return this.hasBuff('arcano') ? Math.max(0.28, baseCdr * 0.8) : baseCdr;
  }

  private getEffectiveFireRate(): number {
    const intervalMult = Math.max(
      0.25,
      Math.pow(0.93, this.biel.upgrades.velocidadeDeAtaque),
    );
    const cadenceBonus =
      this.biel.character === 'martins'
        ? 1 + (this.biel.martinsCadenceStacks ?? 0) * 0.08
        : 1;
    return (this.biel.fireRate * cadenceBonus) / intervalMult;
  }

  private getOrbSpeedMultiplier(): number {
    return 1 + this.biel.upgrades.velocidadeDeAtaque * 0.08;
  }

  private getDoubleStrikeChance(): number {
    return Math.min(0.6, this.biel.upgrades.cadencia * 0.07);
  }

  private getDashMaxCooldown(): number {
    const impulseScale = Math.max(
      0.32,
      Math.pow(0.88, this.biel.upgrades.impulso),
    );
    return Number(
      Math.max(
        0.75,
        BASE_DASH_COOLDOWN * impulseScale * this.getEffectiveCdrScale(),
      ).toFixed(2),
    );
  }

  private getReturnMaxCooldown(): number {
    return RETURN_SKILL_COOLDOWN * this.getEffectiveCdrScale();
  }

  public getBielSkillMaxCooldowns(): BielSkillCooldowns {
    const cdrScale = this.getEffectiveCdrScale();
    const char = this.biel.character;
    const colActive = char === 'francis' && Boolean(this.biel.francisColossus?.active);
    const tigerForm = char === 'taiga' && Boolean(this.biel.taigaTigerForm);
    return {
      bolaDeFogo: Number(
        (getEffectiveHeroSkillMeta(char, 'bolaDeFogo', colActive, tigerForm).cooldown * cdrScale).toFixed(1),
      ),
      estacaDeGelo: Number(
        (getEffectiveHeroSkillMeta(char, 'estacaDeGelo', colActive, tigerForm).cooldown * cdrScale).toFixed(1),
      ),
      laminaDeAgua: Number(
        (getEffectiveHeroSkillMeta(char, 'laminaDeAgua', colActive, tigerForm).cooldown * cdrScale).toFixed(1),
      ),
      chuvaDePedras: Number(
        (getEffectiveHeroSkillMeta(char, 'chuvaDePedras', colActive, tigerForm).cooldown * cdrScale).toFixed(1),
      ),
    };
  }

  private getGoldMultiplier(): number {
    return (
      1 +
      this.biel.upgrades.ganancia * 0.12 +
      this.biel.upgrades.experiencia * 0.03 +
      (this.hasBuff('fonte') ? 0.25 : 0)
    );
  }

  private computeHitDamage(enemy: EnemyState, baseDamage: number): number {
    const u = this.biel.upgrades;
    let dmg = baseDamage * (1 + u.experiencia * 0.03);
    if (enemy.maxHp > 0 && enemy.hp / enemy.maxHp <= 0.35 && u.execucao > 0) {
      dmg *= 1 + u.execucao * 0.15;
    }
    const critChance = Math.min(
      0.85,
      u.precisao * 0.05 + (this.hasBuff('arcano') ? 0.12 : 0),
    );
    if (critChance > 0 && this.nextRand() < critChance) {
      const critMult = 1.5 + u.danoCritico * 0.2;
      dmg *= critMult;
    }
    return dmg;
  }

  private applyLifesteal(dealtDamage: number): void {
    const drainLvl = this.biel.upgrades.drenagem;
    if (drainLvl <= 0 || dealtDamage <= 0) return;
    const ratio = Math.min(0.45, drainLvl * 0.03);
    this.biel.hp = Math.min(this.biel.maxHp, this.biel.hp + dealtDamage * ratio);
  }

  private applyEnemyDot(enemy: EnemyState): void {
    const dotLvl = this.biel.upgrades.danoContinuo;
    if (dotLvl <= 0) return;
    const dur = 3.0 * (1 + this.biel.upgrades.duracao * 0.12);
    const dps =
      (4 + dotLvl * 4.5) * (1 + this.biel.upgrades.poderArcano * 0.08);
    enemy.dotTimer = Math.max(enemy.dotTimer ?? 0, dur);
    enemy.dotDps = Math.max(enemy.dotDps ?? 0, dps);
  }

  private upgradeDropTier(kind: DropKind): DropKind {
    if (kind === 'EssenciaVerde') return 'LascaQuartzo';
    if (kind === 'LascaQuartzo') return 'CristalEtereo';
    return 'NucleoArcano';
  }

  public performDash(dirX = 0, dirZ = 0): boolean {
    if (
      this.biel.francisColossus?.active ||
      this.francisTectonicDash ||
      this.taigaFlameDash ||
      this.taigaLeap ||
      this.taigaPredatorExec
    ) {
      return false;
    }
    if ((this.biel.dashCooldown ?? 0) > 0) return false;
    const u = this.biel.upgrades;
    const len = Math.hypot(dirX, dirZ);
    const nx = len > 0.001 ? dirX / len : Math.sin(this.biel.yaw);
    const nz = len > 0.001 ? dirZ / len : Math.cos(this.biel.yaw);
    const yaw = Math.atan2(nx, nz);

    this.biel.yaw = yaw;
    const dashSpeed =
      this.getEffectiveSpeed() * (2.6 + Math.min(1.3, u.impulso * 0.14));
    this.biel.dashTimer = 0.22;
    this.biel.dashVx = nx * dashSpeed;
    this.biel.dashVz = nz * dashSpeed;
    this.biel.dashCooldown = this.getDashMaxCooldown();
    this.biel.invulnTimer = Math.max(
      this.biel.invulnTimer ?? 0,
      Math.min(0.85, 0.28 + u.esquiva * 0.05),
    );
    this.events.push({
      type: 'HeroDash',
      character: this.biel.character,
      x: this.biel.x,
      z: this.biel.z,
      yaw,
      inSewer: this.biel.inSewer,
    });
    return true;
  }

  public performBasicAttack(dirX: number, dirZ: number): boolean {
    if (this.biel.attackCooldown > 0) return false;
    const len = Math.hypot(dirX, dirZ);
    if (len < 0.001) return false;

    const u = this.biel.upgrades;
    const nx = dirX / len;
    const nz = dirZ / len;
    const yaw = Math.atan2(nx, nz);

    // Controle remoto do Colosso: ataque básico desferido pelo Colosso de Francis
    const col = this.biel.francisColossus;
    if (this.biel.character === 'francis' && col?.active) {
      col.yaw = yaw;
      this.biel.attackCooldown = Math.max(0.45, 1 / Math.max(0.65, this.getEffectiveFireRate()));
      const nextColStep = (((col.comboStep ?? 0) % 2) + 1) as 1 | 2;
      col.comboStep = nextColStep;
      col.castAnimTimer = 0.28;
      col.castSkillKind = null;
      col.castAnimDuration = 0.28;

      const reach = 4.05 * (1 + u.alcance * 0.08) * (1 + u.areaDeEfeito * 0.08);
      const colDmg =
        (this.getEffectiveBaseDamage() * 1.32 + col.maxHp * 0.04) *
        (nextColStep === 2 ? 1.18 : 1.0);
      const minDot = Math.max(-0.35, 0.0 - u.areaDeEfeito * 0.05);
      for (const enemy of this.enemies) {
        if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(col.inSewer)) continue;
        const dx = enemy.x - col.x;
        const dz = enemy.z - col.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= reach + enemy.radius) {
          const dot = dist > 0.01 ? (dx / dist) * nx + (dz / dist) * nz : 1.0;
          if (dot >= minDot) {
            const dealt = this.computeHitDamage(enemy, colDmg);
            enemy.hp -= dealt;
            enemy.hitFlash = 1.0;
            this.applyEnemyDot(enemy);
            if (!(this.devTestMode && this.devEnemiesPassive)) {
              const kb = enemy.isBoss ? 0.55 : 1.85;
              enemy.x += nx * kb;
              enemy.z += nz * kb;
            }
            this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
          }
        }
      }
      this.events.push({
        type: 'FrancisColossusPunch',
        x: col.x,
        z: col.z,
        yaw,
        comboStep: nextColStep,
        isQuake: false,
        radius: reach,
        inSewer: col.inSewer,
      });
      return true;
    }

    this.biel.yaw = yaw;
    this.biel.attackCooldown = 1 / this.getEffectiveFireRate();
    this.biel.castAnimTimer = 0.22;

    const profile = CHARACTERS[this.biel.character];
    const isFrancis = this.biel.character === 'francis';
    const francisMaxHpBonus = isFrancis ? this.biel.maxHp * 0.045 : 0;
    const baseDmg = this.getEffectiveBaseDamage() + francisMaxHpBonus;
    const multiScore = u.multidisparo * 0.14;
    const extraCount =
      Math.floor(multiScore) + (this.nextRand() < (multiScore % 1) ? 1 : 0);
    const rangeMult = 1 + u.alcance * 0.12;
    const durMult = 1 + u.duracao * 0.12;
    const areaMult = 1 + u.areaDeEfeito * 0.12;
    const orbSpeedScale = this.getOrbSpeedMultiplier();
    const doubleStrike =
      u.cadencia > 0 && this.nextRand() < this.getDoubleStrikeChance();

    let comboStep: 1 | 2 | 3 | undefined;
    let meleeReach: number | undefined;
    let meleeArc: number | undefined;

    if (profile.attackStyle === 'distancia') {
      const isDream = this.biel.character === 'ariana';
      const isBielInk = this.biel.character === 'biel';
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
          kind: isDream ? 'dream' : 'arcane',
          visualVariant: isBielInk ? 'biel_ink' : undefined,
          x: this.biel.x + sx * 0.9,
          y: 1.15,
          z: this.biel.z + sz * 0.9,
          vx: sx * orbSpeed,
          vz: sz * orbSpeed,
          damage: baseDmg,
          ttl: baseTtl,
          pierceLeft: u.perfuracao,
          ricochetLeft: u.ricochete,
          hitIds: [],
          extraRadius: extraR,
          inSewer: this.biel.inSewer,
        });
      }
      if (doubleStrike) {
        this.orbs.push({
          id: this.allocId(),
          kind: isDream ? 'dream' : 'arcane',
          visualVariant: isBielInk ? 'biel_ink' : undefined,
          x: this.biel.x + nx * 1.45,
          y: 1.15,
          z: this.biel.z + nz * 1.45,
          vx: nx * orbSpeed * 1.05,
          vz: nz * orbSpeed * 1.05,
          damage: baseDmg * 0.65,
          ttl: baseTtl,
          pierceLeft: u.perfuracao,
          ricochetLeft: u.ricochete,
          hitIds: [],
          extraRadius: extraR * 0.92,
          inSewer: this.biel.inSewer,
        });
      }
    } else {
      // Corpo a corpo: Martins (combo de 3 socos), Ely (combo de 3 garras) e Francis (combo de 3 marteladas)
      const nextStep = (((this.biel.comboStep ?? 0) % 3) + 1) as 1 | 2 | 3;
      this.biel.comboStep = nextStep;
      this.biel.comboResetTimer = Math.max(
        1.15,
        (1 / Math.max(0.5, this.getEffectiveFireRate())) * 2.2,
      );
      comboStep = nextStep;

      const comboDmgMult =
        nextStep === 3 ? 1.45 : nextStep === 2 ? 1.12 : 1.0;
      const comboReachMult =
        nextStep === 3 ? 1.25 : nextStep === 2 ? 1.06 : 1.0;
      const comboArcBonus =
        nextStep === 3 ? 0.18 : nextStep === 2 ? 0.05 : 0;

      const isFrancis = this.biel.character === 'francis';
      const isBaldur = this.biel.character === 'baldur';
      const isMartins = this.biel.character === 'martins';
      const isTaiga = this.biel.character === 'taiga';
      const isTaigaTiger = isTaiga && Boolean(this.biel.taigaTigerForm);
      const martinsReachBonus =
        isMartins && (this.biel.martinsStepReachBuffTimer ?? 0) > 0
          ? MARTINS_STEP_REACH_BONUS
          : 0;
      if (isMartins && martinsReachBonus > 0) {
        this.biel.martinsStepReachBuffTimer = 0;
      }
      const martinsPrevForm: MartinsStrikeForm = this.biel.martinsLastStrikeForm ?? 'soco';
      const martinsEmpoweredReady =
        isMartins && (this.biel.martinsCadenceStacks ?? 0) >= MARTINS_MAX_CADENCE_STACKS;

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

      const runMeleePass = (dmgScale: number): number => {
        let passHits = 0;
        for (const enemy of this.enemies) {
          if (Boolean(enemy.inSewer) !== Boolean(this.biel.inSewer)) continue;
          const dx = enemy.x - this.biel.x;
          const dz = enemy.z - this.biel.z;
          const dist = Math.hypot(dx, dz);
          if (dist <= reach + enemy.radius) {
            const dot =
              dist > 0.01 ? (dx / dist) * nx + (dz / dist) * nz : 1.0;
            if (dot >= minDot) {
              let rawHitDmg = baseDmg * comboDmgMult * dmgScale;
              let procMarkHeal = 0;
              if (isTaigaTiger && (enemy.taigaHuntMarkTimer ?? 0) > 0) {
                enemy.taigaHuntMarkTimer = 0;
                enemy.taigaHuntMarkOwnerId = undefined;
                rawHitDmg += baseDmg * 0.55 + Math.min(baseDmg * 2.2, enemy.maxHp * 0.04);
                procMarkHeal = Math.max(10, Math.round(this.biel.maxHp * 0.07));
                this.biel.hp = Math.min(this.biel.maxHp, this.biel.hp + procMarkHeal);
                this.events.push({
                  type: 'TaigaHuntMarkProc',
                  x: enemy.x,
                  z: enemy.z,
                  heal: procMarkHeal,
                  inSewer: enemy.inSewer,
                });
              }
              const dealt = this.computeHitDamage(enemy, rawHitDmg);
              enemy.hp -= dealt;
              enemy.hitFlash = 1.0;
              this.applyLifesteal(dealt);
              this.applyEnemyDot(enemy);
              if (isTaiga) {
                this.recordTaigaEnemyDamage(
                  enemy,
                  TAIGA_ESSENCE_MELEE + (enemy.isBoss ? TAIGA_ESSENCE_BOSS_BONUS : 0),
                );
              }
              if (!(this.devTestMode && this.devEnemiesPassive)) {
                const kbScale = enemy.isBoss ? 0.35 : 1.0;
                enemy.x += nx * knockback * kbScale;
                enemy.z += nz * knockback * kbScale;
              }
              passHits += 1;
              this.events.push({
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

      // Passiva de Martins (Cadência Ancestral): acumula até 5 cargas, fortalece o golpe ao máximo e decai ao errar
      if (isMartins) {
        const nextForm: MartinsStrikeForm =
          nextStep === 1 ? 'soco' : nextStep === 2 ? 'cotovelada' : 'chute';
        if (martinsEmpoweredReady && hits > 0) {
          this.biel.martinsCadenceStacks = 0;
          this.biel.martinsCadenceTimer = 0;
          const healAmt = Math.max(8, Math.round(this.biel.maxHp * 0.06));
          this.biel.hp = Math.min(this.biel.maxHp, this.biel.hp + healAmt);
          this.events.push({
            type: 'MartinsEmpoweredHit',
            form: martinsPrevForm,
            x: this.biel.x + nx * 1.4,
            z: this.biel.z + nz * 1.4,
            yaw,
            heal: healAmt,
            inSewer: this.biel.inSewer,
          });
        } else if (hits > 0) {
          this.biel.martinsCadenceStacks = Math.min(
            MARTINS_MAX_CADENCE_STACKS,
            (this.biel.martinsCadenceStacks ?? 0) + 1,
          );
          this.biel.martinsCadenceTimer = MARTINS_CADENCE_HOLD_DURATION;
        } else if ((this.biel.martinsCadenceStacks ?? 0) > 0) {
          this.biel.martinsCadenceTimer = Math.min(
            this.biel.martinsCadenceTimer ?? MARTINS_CADENCE_HOLD_DURATION,
            MARTINS_CADENCE_WHIFF_HOLD,
          );
        }
        this.biel.martinsLastStrikeForm = nextForm;
      }

      // Passiva de Francis (Coração de Granito): 5 fragmentos fortalecem próximo ataque e curam
      if (
        isFrancis &&
        hits > 0 &&
        (this.biel.francisGraniteStacks ?? 0) >= FRANCIS_MAX_GRANITE_STACKS
      ) {
        this.biel.francisGraniteStacks = 0;
        const burstX = this.biel.x + nx * 1.45;
        const burstZ = this.biel.z + nz * 1.45;
        const burstDmg = baseDmg * 0.55 + this.biel.maxHp * 0.08;
        const burstRadius = 3.4 * (1 + u.areaDeEfeito * 0.1);
        for (const enemy of this.enemies) {
          if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(this.biel.inSewer)) continue;
          const dist = Math.hypot(enemy.x - burstX, enemy.z - burstZ);
          if (dist <= burstRadius + enemy.radius) {
            const dealt = this.computeHitDamage(enemy, burstDmg);
            enemy.hp -= dealt;
            enemy.hitFlash = 1.0;
            this.applyLifesteal(dealt);
          }
        }
        const healAmt = Math.max(8, Math.round(this.biel.maxHp * 0.07));
        this.biel.hp = Math.min(this.biel.maxHp, this.biel.hp + healAmt);
        this.events.push({
          type: 'FrancisGraniteBurst',
          x: burstX,
          z: burstZ,
          heal: healAmt,
          inSewer: this.biel.inSewer,
        });
      }
      // Multidisparo para corpo a corpo dispara ondas curtas de corte/choque no arco frontal
      for (let i = 0; i < extraCount; i++) {
        const offsetIdx = i - (extraCount - 1) / 2;
        const waveYaw = yaw + offsetIdx * 0.24;
        const sx = Math.sin(waveYaw);
        const sz = Math.cos(waveYaw);
        this.orbs.push({
          id: this.allocId(),
          kind: 'melee_wave',
          x: this.biel.x + sx * 1.15,
          y: 0.95,
          z: this.biel.z + sz * 1.15,
          vx: sx * 14.5 * orbSpeedScale,
          vz: sz * 14.5 * orbSpeedScale,
          damage: baseDmg * 0.72 * comboDmgMult,
          ttl: 0.28 * rangeMult * durMult,
          pierceLeft: 2 + u.perfuracao,
          ricochetLeft: 0,
          hitIds: [],
          extraRadius: 0.92 * areaMult,
          knockbackDist: isFrancis ? 0.95 : isBaldur ? 0.85 : 0.45,
          inSewer: this.biel.inSewer,
        });
      }
      // Ely (vampira) drena vida por inimigo atingido (+5 no 3º golpe do combo, +3 nos demais)
      if (this.biel.character === 'ely' && hits > 0) {
        const drainPerHit = nextStep === 3 ? 5 : 3;
        this.biel.hp = Math.min(this.biel.maxHp, this.biel.hp + hits * drainPerHit);
      }
    }

    this.events.push({
      type: 'BasicAttack',
      character: this.biel.character,
      x: this.biel.x,
      z: this.biel.z,
      yaw,
      comboStep,
      meleeReach,
      meleeArc,
      inSewer: this.biel.inSewer,
    });
    return true;
  }

  public useReturnSkill(): boolean {
    if (this.biel.returnCooldown > 0) return false;
    if (this.biel.francisColossus?.active) {
      this.recallFrancisColossus(false, true);
    }
    this.francisTectonicDash = null;
    this.clearMartinsTransientStates();
    this.clearTaigaTransientStates();
    const fromX = this.biel.x;
    const fromZ = this.biel.z;
    const toX =
      this.biel.returnPoint === 'cidade' ? CITY_ALTAR_POS.x : ALTAR_POS.x + 2.4;
    const toZ =
      this.biel.returnPoint === 'cidade' ? CITY_ALTAR_POS.z + 3.2 : ALTAR_POS.z;
    this.biel.inSewer = false;
    this.biel.x = toX;
    this.biel.z = toZ;
    this.biel.dashTimer = 0;
    this.biel.returnCooldown = this.getReturnMaxCooldown();
    this.events.push({
      type: 'ReturnUsed',
      fromX,
      fromZ,
      toX,
      toZ,
      character: this.biel.character,
    });
    return true;
  }

  private constrainEnemyPosition(
    enemy: EnemyState,
    x: number,
    z: number,
  ): [number, number] {
    if (enemy.inSewer) {
      return resolveSewerStaticCollisions(x, z, Math.max(0.55, enemy.radius * 0.6));
    }
    if (enemy.zone === 1) {
      const [zx, zz] = resolveZone1ActorObstacles(x, z, Math.max(0, enemy.radius - 0.45));
      return [Math.max(-21.0, Math.min(21.0, zx)), Math.max(-19.5, Math.min(19.5, zz))];
    }
    if (enemy.zone === 2) {
      const [zx, zz] = resolveZone2ActorObstacles(x, z, Math.max(0, enemy.radius - 0.45));
      return [Math.max(-30.0, Math.min(30.0, zx)), Math.max(-84.5, Math.min(-30.5, zz))];
    }
    if (enemy.zone === 3) {
      const [zx, zz] = resolveZone3ActorObstacles(x, z, Math.max(0, enemy.radius - 0.45));
      return [Math.max(-43.0, Math.min(43.0, zx)), Math.max(-177.0, Math.min(-97.5, zz))];
    }
    if (enemy.zone === 5 || enemy.zone === 6 || enemy.zone === 7) {
      return resolveSingleForestCollisions(enemy.zone, x, z);
    }
    return this.constrainPosition(x, z);
  }

  private countEnemyBielAnnotations(enemy: EnemyState): number {
    const a = enemy.bielAnnotations;
    if (!a) return 0;
    let c = 0;
    if ((a.semente ?? 0) > 0) c += 1;
    if ((a.coordenada ?? 0) > 0) c += 1;
    if ((a.instante ?? 0) > 0) c += 1;
    return c;
  }

  private isEnemyInsideChargingAxiom(enemy: EnemyState): boolean {
    for (const ax of this.bielAxiomZones) {
      if (ax.timer <= 0 || Boolean(ax.inSewer) !== Boolean(enemy.inSewer)) continue;
      if (Math.hypot(enemy.x - ax.x, enemy.z - ax.z) <= ax.radius + enemy.radius) {
        return true;
      }
    }
    return false;
  }

  private triggerBielCorrelation(
    enemy: EnemyState,
    baseDmg: number,
    empowered = false,
  ): BielCorrelationKind | null {
    const a = enemy.bielAnnotations;
    if (!a) return null;
    const hasS = (a.semente ?? 0) > 0;
    const hasC = (a.coordenada ?? 0) > 0;
    const hasI = (a.instante ?? 0) > 0;
    const count = (hasS ? 1 : 0) + (hasC ? 1 : 0) + (hasI ? 1 : 0);
    if (count < 2) return null;

    const u = this.biel.upgrades;
    const durMult = 1 + u.duracao * 0.12;
    const areaMult = 1 + u.areaDeEfeito * 0.12;
    const fromX = enemy.x;
    const fromZ = enemy.z;

    if (hasS && hasC && hasI) {
      const dmg = this.computeHitDamage(enemy, baseDmg * (empowered ? 2.55 : 1.75));
      enemy.hp -= dmg;
      enemy.hitFlash = 1.0;
      this.applyLifesteal(dmg);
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
      this.events.push({
        type: 'BielCorrelationTriggered',
        correlation: 'tese_completa',
        x: fromX,
        z: fromZ,
        empowered,
        inSewer: enemy.inSewer,
      });
      this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
      return 'tese_completa';
    }

    if (hasS && hasC) {
      const dmg = this.computeHitDamage(enemy, baseDmg * 1.18);
      enemy.hp -= dmg;
      enemy.hitFlash = 1.0;
      this.applyLifesteal(dmg);
      enemy.rootTimer = Math.max(enemy.rootTimer ?? 0, 1.35 * durMult);
      delete a.semente;
      delete a.coordenada;
      delete a.coordPortalX;
      delete a.coordPortalZ;
      if ((a.instante ?? 0) <= 0) enemy.bielAnnotations = undefined;
      this.events.push({
        type: 'BielCorrelationTriggered',
        correlation: 'jardim_impossivel',
        x: fromX,
        z: fromZ,
        inSewer: enemy.inSewer,
      });
      this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
      return 'jardim_impossivel';
    }

    if (hasC && hasI) {
      const portalX = a.coordPortalX ?? fromX;
      const portalZ = a.coordPortalZ ?? fromZ;
      const [toX, toZ] = this.constrainEnemyPosition(enemy, portalX, portalZ);
      const dmg = this.computeHitDamage(enemy, baseDmg * 1.05);
      enemy.hp -= dmg;
      enemy.hitFlash = 1.0;
      this.applyLifesteal(dmg);
      enemy.slowTimer = Math.max(enemy.slowTimer ?? 0, 1.4 * durMult);
      if (!(this.devTestMode && this.devEnemiesPassive)) {
        enemy.x = toX;
        enemy.z = toZ;
      }
      delete a.coordenada;
      delete a.instante;
      delete a.coordPortalX;
      delete a.coordPortalZ;
      if ((a.semente ?? 0) <= 0) enemy.bielAnnotations = undefined;
      this.events.push({
        type: 'BielCorrelationTriggered',
        correlation: 'paradoxo_espacial',
        x: fromX,
        z: fromZ,
        toX,
        toZ,
        inSewer: enemy.inSewer,
      });
      this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
      return 'paradoxo_espacial';
    }

    // hasS && hasI -> Floração Prematura
    const dmg = this.computeHitDamage(enemy, baseDmg * 1.28);
    enemy.hp -= dmg;
    enemy.hitFlash = 1.0;
    this.applyLifesteal(dmg);
    enemy.slowTimer = Math.max(enemy.slowTimer ?? 0, 2.2 * durMult);
    const splashR = 2.6 * areaMult;
    for (const other of this.enemies) {
      if (other.id === enemy.id || other.hp <= 0) continue;
      if (Boolean(other.inSewer) !== Boolean(enemy.inSewer)) continue;
      if (Math.hypot(other.x - fromX, other.z - fromZ) <= splashR + other.radius) {
        const splashDmg = this.computeHitDamage(other, baseDmg * 0.65);
        other.hp -= splashDmg;
        other.hitFlash = 1.0;
        other.slowTimer = Math.max(other.slowTimer ?? 0, 1.5 * durMult);
      }
    }
    delete a.semente;
    delete a.instante;
    if ((a.coordenada ?? 0) <= 0) enemy.bielAnnotations = undefined;
    this.events.push({
      type: 'BielCorrelationTriggered',
      correlation: 'floracao_prematura',
      x: fromX,
      z: fromZ,
      inSewer: enemy.inSewer,
    });
    this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
    return 'floracao_prematura';
  }

  private applyBielAnnotationAndCorrelation(
    enemy: EnemyState,
    kind: BielAnnotationKind,
    baseDmg: number,
    portalCoord?: { x: number; z: number },
  ): void {
    if (this.biel.character !== 'biel' || enemy.hp <= 0) return;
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
      this.triggerBielCorrelation(enemy, baseDmg, false);
    }
  }

  public getBielSkillRecastState(): BielSkillRecastState {
    if (this.biel.character === 'francis') {
      const col = this.biel.francisColossus;
      return {
        seedActive: false,
        portalAwaitingB: false,
        temporalActive: false,
        francisColossusActive: Boolean(col?.active),
        francisColossusRemaining: col?.active ? Number(Math.max(0, col.timer).toFixed(1)) : undefined,
      };
    }
    if (this.biel.character === 'martins') {
      return {
        seedActive: false,
        portalAwaitingB: false,
        temporalActive: false,
        martinsCapoeiraStep: this.martinsCapoeira ? this.martinsCapoeira.nextStep : 0,
        martinsGuardCounterReady:
          Boolean(this.biel.martinsGuardBlocked) &&
          (this.biel.martinsGuardCounterTimer ?? 0) > 0,
        martinsUltActive: Boolean(this.martinsRoda),
      };
    }
    if (this.biel.character === 'taiga') {
      const qTimer = this.biel.taigaQRecastTimer ?? 0;
      const wTimer = this.biel.taigaGuardTimer ?? 0;
      const wShield = this.biel.taigaGuardShield ?? 0;
      return {
        seedActive: false,
        portalAwaitingB: false,
        temporalActive: false,
        taigaQRecastActive: !this.biel.taigaTigerForm && qTimer > 0,
        taigaQRecastRemaining:
          !this.biel.taigaTigerForm && qTimer > 0 ? Number(qTimer.toFixed(1)) : undefined,
        taigaGuardActive: !this.biel.taigaTigerForm && wTimer > 0 && wShield > 0,
        taigaGuardRemaining:
          !this.biel.taigaTigerForm && wTimer > 0 && wShield > 0
            ? Number(wTimer.toFixed(1))
            : undefined,
        taigaTigerForm: Boolean(this.biel.taigaTigerForm),
      };
    }
    if (this.biel.character !== 'biel') {
      return { seedActive: false, portalAwaitingB: false, temporalActive: false };
    }
    const seedActive = this.orbs.some(
      (o) => o.kind === 'herbario_seed' && (o.ownerId ?? 'local') === 'local',
    );
    const portalAwaitingB = this.bielPortals.some(
      (p) => p.ownerId === 'local' && p.awaitingB && p.ttl > 0,
    );
    let temporalRemaining = 0;
    for (const enemy of this.enemies) {
      if (
        enemy.hp > 0 &&
        enemy.bielTemporalMark?.ownerId === 'local' &&
        enemy.bielTemporalMark.remaining > temporalRemaining
      ) {
        temporalRemaining = enemy.bielTemporalMark.remaining;
      }
    }
    return {
      seedActive,
      portalAwaitingB,
      temporalActive: temporalRemaining > 0,
      temporalRemaining: temporalRemaining > 0 ? Number(temporalRemaining.toFixed(1)) : undefined,
    };
  }

  public updateMartinsRodaAim(dirX: number, dirZ: number): void {
    if (this.biel.character !== 'martins' || !this.martinsRoda) return;
    const len = Math.hypot(dirX, dirZ);
    if (len < 0.001) return;
    const nx = dirX / len;
    const nz = dirZ / len;
    this.martinsRoda.targetDx = nx;
    this.martinsRoda.targetDz = nz;
    this.martinsRoda.yaw = Math.atan2(nx, nz);
    this.biel.yaw = this.martinsRoda.yaw;
  }

  public applyPlayerCrowdControl(_kind?: string): boolean {
    if ((this.biel.invulnTimer ?? 0) > 0) return false;
    if (this.biel.character === 'martins' && this.martinsRoda) {
      this.martinsRoda = null;
      this.biel.martinsUltTimer = 0;
      this.biel.martinsUltEmpowered = false;
      this.events.push({
        type: 'MartinsRodaInterrupted',
        x: this.biel.x,
        z: this.biel.z,
        inSewer: this.biel.inSewer,
      });
      return true;
    }
    return false;
  }

  private executeMartinsCapoeiraStep(
    step: 1 | 2 | 3,
    yaw: number,
    accelerated: boolean,
    hitCounts: Record<number, number>,
    alreadyBonusGranted: boolean,
  ): boolean {
    const u = this.biel.upgrades;
    const areaMult = 1 + u.areaDeEfeito * 0.12;
    const nx = Math.sin(yaw);
    const nz = Math.cos(yaw);
    const dmgBase = this.getEffectiveBaseDamage() * 1.12;
    const stepDmgMult = step === 1 ? 0.85 : step === 2 ? 1.32 : 1.2;
    const reach = (step === 1 ? 2.95 : step === 2 ? 3.15 : 3.2) * (1 + u.alcance * 0.1);
    const aoeRadius = (step === 3 ? 2.7 : 1.8) * areaMult;
    const impactX = this.biel.x + nx * (step === 3 ? 1.35 : 1.05);
    const impactZ = this.biel.z + nz * (step === 3 ? 1.35 : 1.05);

    this.biel.yaw = yaw;
    this.biel.castAnimTimer = accelerated ? 0.22 : 0.3;
    this.biel.martinsLastStrikeForm =
      step === 1 ? 'soco' : step === 2 ? 'cotovelada' : 'chute';

    let bonusGranted = alreadyBonusGranted;
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(this.biel.inSewer)) continue;
      const dx = enemy.x - this.biel.x;
      const dz = enemy.z - this.biel.z;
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
      const dealt = this.computeHitDamage(enemy, dmgBase * stepDmgMult);
      enemy.hp -= dealt;
      enemy.hitFlash = 1.0;
      this.applyLifesteal(dealt);
      this.applyEnemyDot(enemy);
      if (step === 3 && !(this.devTestMode && this.devEnemiesPassive)) {
        const kb = enemy.isBoss ? 0.45 : 1.55;
        const kLen = Math.max(0.05, Math.hypot(enemy.x - this.biel.x, enemy.z - this.biel.z));
        enemy.x += ((enemy.x - this.biel.x) / kLen) * kb;
        enemy.z += ((enemy.z - this.biel.z) / kLen) * kb;
      }
      hitCounts[enemy.id] = (hitCounts[enemy.id] ?? 0) + 1;
      if (!bonusGranted && hitCounts[enemy.id] >= 3) {
        bonusGranted = true;
        this.biel.martinsCadenceStacks = Math.min(
          MARTINS_MAX_CADENCE_STACKS,
          (this.biel.martinsCadenceStacks ?? 0) + 1,
        );
        this.biel.martinsCadenceTimer = MARTINS_CADENCE_HOLD_DURATION;
      }
      this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
    }

    this.events.push({
      type: 'MartinsCapoeiraStrike',
      step,
      x: impactX,
      z: impactZ,
      yaw,
      radius: step === 3 ? aoeRadius : reach,
      accelerated,
      inSewer: this.biel.inSewer,
    });
    return bonusGranted;
  }

  private executeMartinsRodaStep(stepIndex: number, isFinal: boolean): void {
    const roda = this.martinsRoda;
    if (!roda) return;
    const u = this.biel.upgrades;
    const areaMult = 1 + u.areaDeEfeito * 0.12;
    const empowered = roda.empowered;
    const yaw = roda.yaw;
    const nx = Math.sin(yaw);
    const nz = Math.cos(yaw);
    const baseDmg = this.getEffectiveBaseDamage() * 1.12;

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

    const hitCenterX = isFinal ? this.biel.x + nx * 0.9 : this.biel.x + nx * 0.65;
    const hitCenterZ = isFinal ? this.biel.z + nz * 0.9 : this.biel.z + nz * 0.65;

    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(this.biel.inSewer)) continue;
      const d = Math.hypot(enemy.x - hitCenterX, enemy.z - hitCenterZ);
      if (d <= radius + enemy.radius) {
        const dealt = this.computeHitDamage(enemy, dmg);
        enemy.hp -= dealt;
        enemy.hitFlash = 1.0;
        this.applyLifesteal(dealt);
        this.applyEnemyDot(enemy);
        if (!(this.devTestMode && this.devEnemiesPassive)) {
          const kb = isFinal ? (enemy.isBoss ? 0.55 : 2.0) : (enemy.isBoss ? 0.1 : 0.35);
          const kLen = Math.max(0.05, Math.hypot(enemy.x - this.biel.x, enemy.z - this.biel.z));
          enemy.x += ((enemy.x - this.biel.x) / kLen) * kb;
          enemy.z += ((enemy.z - this.biel.z) / kLen) * kb;
        }
        this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
      }
    }

    this.events.push({
      type: 'MartinsRodaStep',
      step: stepIndex,
      kind,
      x: hitCenterX,
      z: hitCenterZ,
      yaw,
      radius,
      empowered,
      inSewer: this.biel.inSewer,
    });
  }

  private triggerFrancisMountainShatter(): void {
    if (this.biel.character !== 'francis') return;
    const u = this.biel.upgrades;
    const areaMult = (1 + u.areaDeEfeito * 0.12) * 1.15;
    const radius = 4.2 * areaMult;
    const dmg = (this.getEffectiveBaseDamage() * 1.12 + this.biel.maxHp * 0.05) * 0.85;
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(this.biel.inSewer)) continue;
      if (Math.hypot(enemy.x - this.biel.x, enemy.z - this.biel.z) <= radius + enemy.radius) {
        const dealt = this.computeHitDamage(enemy, dmg);
        enemy.hp -= dealt;
        enemy.hitFlash = 1.0;
        this.applyLifesteal(dealt);
        this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
      }
    }
    this.events.push({
      type: 'FrancisMountainSkinShatter',
      x: this.biel.x,
      z: this.biel.z,
      radius,
      inSewer: this.biel.inSewer,
    });
  }

  private triggerColossusQuake(cx: number, cz: number, radius: number, dmg: number, inSewer = false): void {
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(inSewer)) continue;
      const dist = Math.hypot(enemy.x - cx, enemy.z - cz);
      if (dist <= radius + enemy.radius) {
        const dealt = this.computeHitDamage(enemy, dmg);
        enemy.hp -= dealt;
        enemy.hitFlash = 1.0;
        enemy.slowTimer = Math.max(enemy.slowTimer ?? 0, 1.5);
        this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
      }
    }
    this.events.push({
      type: 'FrancisColossusQuake',
      x: cx,
      z: cz,
      radius,
      inSewer,
    });
  }

  private recallFrancisColossus(colossusDestroyed: boolean, silent = false): void {
    const col = this.biel.francisColossus;
    if (!col || !col.active) return;

    const baseProfileHp = CHARACTERS.francis.baseHp;
    const restoredMaxHp =
      baseProfileHp +
      FRANCIS_PASSIVE_HP_BONUS +
      this.biel.upgrades.vitalidade * 20;
    const anchoredRatio = Math.max(
      0.05,
      Math.min(1, this.biel.hp / Math.max(1, this.biel.maxHp)),
    );
    this.biel.maxHp = restoredMaxHp;
    this.biel.hp = this.devTestMode && this.devInvincible
      ? restoredMaxHp
      : Math.max(1, Math.min(restoredMaxHp, Math.round(restoredMaxHp * anchoredRatio)));

    if (colossusDestroyed) {
      this.biel.francisExhaustionTimer = FRANCIS_EXHAUSTION_DURATION;
    }

    if (!this.biel.bielSkillCooldowns) {
      this.biel.bielSkillCooldowns = createInitialBielSkillCooldowns();
    }
    const cdrScale = this.getEffectiveCdrScale();
    this.biel.bielSkillCooldowns.chuvaDePedras = Number(
      (getHeroSkillMeta('francis', 'chuvaDePedras').cooldown * cdrScale).toFixed(1),
    );

    const fromX = col.x;
    const fromZ = col.z;
    this.biel.francisColossus = null;
    this.francisColossusDashHitIds = [];

    if (!silent) {
      this.events.push({
        type: 'FrancisColossusReturn',
        fromX,
        fromZ,
        toX: this.biel.x,
        toZ: this.biel.z,
        exhausted: colossusDestroyed,
        inSewer: this.biel.inSewer,
      });
    }
  }

  private grantTaigaEssence(amount: number): void {
    if (this.biel.character !== 'taiga' || this.biel.taigaTigerForm || amount <= 0) {
      return;
    }
    const next = Math.min(TAIGA_MAX_ESSENCE, (this.biel.taigaEssence ?? 0) + amount);
    this.biel.taigaEssence = next;
    if (next >= TAIGA_MAX_ESSENCE) {
      this.biel.taigaTigerForm = true;
      this.taigaFlameDash = null;
      this.biel.taigaQRecastTimer = 0;
      this.biel.taigaGuardTimer = 0;
      this.biel.taigaGuardShield = 0;
      this.biel.taigaGuardStoredEnergy = 0;
      if (this.biel.bielSkillCooldowns) {
        this.biel.bielSkillCooldowns.bolaDeFogo = 0;
        this.biel.bielSkillCooldowns.estacaDeGelo = 0;
        this.biel.bielSkillCooldowns.laminaDeAgua = 0;
      }
      this.events.push({
        type: 'TaigaTransformed',
        x: this.biel.x,
        z: this.biel.z,
        inSewer: this.biel.inSewer,
      });
    }
  }

  private recordTaigaEnemyDamage(enemy: EnemyState, essenceAmount: number): void {
    if (this.biel.character !== 'taiga') return;
    this.taigaHitMarks.set(enemy.id, 5.0);
    if (!this.biel.taigaTigerForm && essenceAmount > 0) {
      this.grantTaigaEssence(essenceAmount);
    }
  }

  private detonateTaigaGuardianBlessing(): void {
    if (this.biel.character !== 'taiga') return;
    const u = this.biel.upgrades;
    const areaMult = 1 + u.areaDeEfeito * 0.12;
    const durMult = 1 + u.duracao * 0.12;
    const stored = this.biel.taigaGuardStoredEnergy ?? 0;
    this.biel.taigaGuardTimer = 0;
    this.biel.taigaGuardShield = 0;
    this.biel.taigaGuardStoredEnergy = 0;

    if (!this.biel.bielSkillCooldowns) {
      this.biel.bielSkillCooldowns = createInitialBielSkillCooldowns();
    }
    this.biel.bielSkillCooldowns.estacaDeGelo = this.getBielSkillMaxCooldowns().estacaDeGelo;

    const radius = 4.15 * areaMult;
    const baseDmg = this.getEffectiveBaseDamage();
    const blastDmg = baseDmg * 0.95 + stored * 1.15;

    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(this.biel.inSewer)) continue;
      const d = Math.hypot(enemy.x - this.biel.x, enemy.z - this.biel.z);
      if (d <= radius + enemy.radius) {
        const dealt = this.computeHitDamage(enemy, blastDmg);
        enemy.hp -= dealt;
        enemy.hitFlash = 1.0;
        enemy.slowTimer = Math.max(enemy.slowTimer ?? 0, 1.2 * durMult);
        this.applyLifesteal(dealt);
        this.applyEnemyDot(enemy);
        this.recordTaigaEnemyDamage(
          enemy,
          d <= 3.6 + enemy.radius
            ? TAIGA_ESSENCE_MELEE
            : TAIGA_ESSENCE_RANGED,
        );
        this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
      }
    }

    this.events.push({
      type: 'TaigaGuardianBlast',
      x: this.biel.x,
      z: this.biel.z,
      radius,
      storedEnergy: Math.round(stored),
      inSewer: this.biel.inSewer,
    });
  }

  private executeTaigaTigerQStep(
    step: 1 | 2,
    yaw: number,
    dmg: number,
    reach: number,
    firstHitIds: number[],
  ): void {
    const nx = Math.sin(yaw);
    const nz = Math.cos(yaw);
    const durMult = 1 + this.biel.upgrades.duracao * 0.12;
    this.biel.yaw = yaw;
    this.biel.castAnimTimer = 0.24;

    let markedCount = 0;
    const hitMult = step === 1 ? 0.88 : 1.18;
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(this.biel.inSewer)) continue;
      const dx = enemy.x - this.biel.x;
      const dz = enemy.z - this.biel.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= reach + enemy.radius) {
        const dot = dist > 0.01 ? (dx / dist) * nx + (dz / dist) * nz : 1.0;
        if (dot >= -0.15) {
          const dealt = this.computeHitDamage(enemy, dmg * hitMult);
          enemy.hp -= dealt;
          enemy.hitFlash = 1.0;
          this.applyLifesteal(dealt);
          this.applyEnemyDot(enemy);
          this.recordTaigaEnemyDamage(enemy, 0);
          if (step === 1) {
            if (!firstHitIds.includes(enemy.id)) {
              firstHitIds.push(enemy.id);
            }
          } else if (firstHitIds.includes(enemy.id)) {
            enemy.taigaHuntMarkTimer = Math.max(
              enemy.taigaHuntMarkTimer ?? 0,
              TAIGA_HUNT_MARK_DURATION * durMult,
            );
            enemy.taigaHuntMarkOwnerId = 'local';
            markedCount += 1;
          }
          this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
        }
      }
    }

    this.events.push({
      type: 'TaigaTigerClaw',
      step,
      x: this.biel.x + nx * 1.15,
      z: this.biel.z + nz * 1.15,
      yaw,
      radius: reach,
      markedCount: step === 2 ? markedCount : undefined,
      inSewer: this.biel.inSewer,
    });
  }

  private executeTaigaTigerRoarBlast(): void {
    const roar = this.taigaRoarPending;
    if (!roar) return;
    this.taigaRoarPending = null;
    this.biel.taigaRoarWindupTimer = 0;
    this.biel.castAnimTimer = 0.34;

    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(roar.inSewer)) continue;
      const d = Math.hypot(enemy.x - this.biel.x, enemy.z - this.biel.z);
      if (d <= roar.radius + enemy.radius) {
        const dealt = this.computeHitDamage(enemy, roar.dmg * 1.42);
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
        enemy.taigaHuntMarkOwnerId = 'local';
        this.applyLifesteal(dealt);
        this.applyEnemyDot(enemy);
        this.recordTaigaEnemyDamage(enemy, 0);
        this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
      }
    }

    this.events.push({
      type: 'TaigaRoarBlast',
      x: this.biel.x,
      z: this.biel.z,
      radius: roar.radius,
      inSewer: roar.inSewer,
    });
  }

  private finishTaigaHunterLeap(): void {
    const leap = this.taigaLeap;
    if (!leap) return;
    this.taigaLeap = null;
    this.biel.taigaLeapActive = false;
    this.biel.x = leap.toX;
    this.biel.z = leap.toZ;
    this.biel.velX = 0;
    this.biel.velZ = 0;
    this.biel.castAnimTimer = 0.25;

    let hitMarked = false;
    let killedAny = false;
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(leap.inSewer)) continue;
      const d = Math.hypot(enemy.x - leap.toX, enemy.z - leap.toZ);
      if (d <= leap.radius + enemy.radius) {
        const isMarked = (enemy.taigaHuntMarkTimer ?? 0) > 0;
        if (isMarked) hitMarked = true;
        const dmgMult = isMarked ? 1.35 * 1.45 : 1.35;
        const dealt = this.computeHitDamage(enemy, leap.dmg * dmgMult);
        enemy.hp -= dealt;
        enemy.hitFlash = 1.0;
        this.applyLifesteal(dealt);
        this.applyEnemyDot(enemy);
        this.recordTaigaEnemyDamage(enemy, 0);
        this.taigaLeapMarks.set(enemy.id, {
          ttl: TAIGA_LEAP_KILL_MARK_DURATION,
          castId: leap.castId,
        });
        if (enemy.hp <= 0) killedAny = true;
        this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
      }
    }

    this.events.push({
      type: 'TaigaHunterLeapImpact',
      x: leap.toX,
      z: leap.toZ,
      radius: leap.radius,
      hitMarked,
      inSewer: leap.inSewer,
    });

    if (killedAny && !this.taigaRefundedLeapCastIds.has(leap.castId)) {
      this.taigaRefundedLeapCastIds.add(leap.castId);
      if (this.biel.bielSkillCooldowns) {
        this.biel.bielSkillCooldowns.laminaDeAgua = Number(
          (this.biel.bielSkillCooldowns.laminaDeAgua * 0.3).toFixed(1),
        );
      }
      this.events.push({
        type: 'TaigaLeapReset',
        x: leap.toX,
        z: leap.toZ,
        inSewer: leap.inSewer,
      });
    }
  }

  private triggerTaigaPredatorKillReward(durMult: number): void {
    const healAmt = Math.max(22, Math.round(this.biel.maxHp * 0.18));
    this.biel.hp = Math.min(this.biel.maxHp, this.biel.hp + healAmt);
    this.biel.taigaPredatorHasteTimer = Math.max(
      this.biel.taigaPredatorHasteTimer ?? 0,
      TAIGA_PREDATOR_HASTE_DURATION * durMult,
    );
  }

  private germinateBielSeed(
    seed: ArcaneOrb,
    projectedDir?: { nx: number; nz: number },
  ): void {
    const baseDmg = this.getEffectiveBaseDamage();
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
        if (along >= -0.4 && along <= projLength + enemy.radius && perp <= projHalfWidth + enemy.radius) {
          hit = true;
        }
      }
      if (hit) {
        const dealt = this.computeHitDamage(enemy, seed.damage);
        enemy.hp -= dealt;
        enemy.hitFlash = 1.0;
        this.applyLifesteal(dealt);
        this.applyEnemyDot(enemy);
        enemy.rootTimer = Math.max(enemy.rootTimer ?? 0, isProjected ? 0.75 : 0.6);
        this.applyBielAnnotationAndCorrelation(enemy, 'semente', baseDmg);
        this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
      }
    }

    this.events.push({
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
    if (!this.biel.bielSkillCooldowns) {
      this.biel.bielSkillCooldowns = createInitialBielSkillCooldowns();
    }
    this.biel.bielSkillCooldowns.bolaDeFogo = this.getBielSkillMaxCooldowns().bolaDeFogo;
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
        if (!(this.devTestMode && this.devEnemiesPassive)) {
          enemy.x = toX;
          enemy.z = toZ;
        }
        anyInSewer = anyInSewer || Boolean(enemy.inSewer);
        movedTargets.push({ fromX, fromZ, toX, toZ });
      }
      delete enemy.bielTemporalMark;
    }
    if (movedTargets.length > 0) {
      this.events.push({
        type: 'BielTemporalSnapback',
        targets: movedTargets,
        inSewer: anyInSewer,
      });
      return true;
    }
    return false;
  }

  private detonateAxiomAt(
    centerX: number,
    centerZ: number,
    radius: number,
    baseDmg: number,
    damageMultiplier: number,
    inSewer: boolean | undefined,
    isEcho: boolean,
  ): void {
    const durMult = 1 + this.biel.upgrades.duracao * 0.12;
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(inSewer)) continue;
      const d = Math.hypot(enemy.x - centerX, enemy.z - centerZ);
      if (d <= radius + enemy.radius) {
        const count = this.countEnemyBielAnnotations(enemy);
        if (count === 0) {
          const dealt = this.computeHitDamage(enemy, baseDmg * 1.45 * damageMultiplier);
          enemy.hp -= dealt;
          enemy.hitFlash = 1.0;
          this.applyLifesteal(dealt);
        } else if (count === 1) {
          const dealt = this.computeHitDamage(enemy, baseDmg * 1.85 * damageMultiplier);
          enemy.hp -= dealt;
          enemy.hitFlash = 1.0;
          this.applyLifesteal(dealt);
          enemy.slowTimer = Math.max(enemy.slowTimer ?? 0, 2.4 * durMult);
        } else if (count === 2) {
          const dealt = this.computeHitDamage(enemy, baseDmg * 2.1 * damageMultiplier);
          enemy.hp -= dealt;
          enemy.hitFlash = 1.0;
          this.applyLifesteal(dealt);
          this.triggerBielCorrelation(enemy, baseDmg * damageMultiplier, false);
        } else {
          const dealt = this.computeHitDamage(enemy, baseDmg * 1.25 * damageMultiplier);
          enemy.hp -= dealt;
          enemy.hitFlash = 1.0;
          this.applyLifesteal(dealt);
          this.triggerBielCorrelation(enemy, baseDmg * 1.35 * damageMultiplier, true);
        }
        this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
      }
    }
    this.events.push({
      type: 'BielAxiomDetonated',
      x: centerX,
      z: centerZ,
      radius,
      isEcho,
      inSewer,
    });
  }

  public useBielSkill(
    skill: BielSkillId,
    dirX: number,
    dirZ: number,
    targetDist?: number,
  ): boolean {
    if (!isValidBielSkillId(skill)) return false;
    const unlocked = this.biel.unlockedSkills ?? [];
    const equipped = this.biel.equippedSkills ?? [];
    if (!unlocked.includes(skill) || !equipped.includes(skill)) return false;
    if (!this.biel.bielSkillCooldowns) {
      this.biel.bielSkillCooldowns = createInitialBielSkillCooldowns();
    }

    const len = Math.hypot(dirX, dirZ);
    const nx = len > 0.001 ? dirX / len : Math.sin(this.biel.yaw);
    const nz = len > 0.001 ? dirZ / len : Math.cos(this.biel.yaw);
    const yaw = Math.atan2(nx, nz);

    const u = this.biel.upgrades;
    const char = this.biel.character;
    const rangeMult = (1 + u.alcance * 0.12) * (char === 'ariana' ? 1.12 : 1.0);
    const durMult = 1 + u.duracao * 0.12;
    const areaMult = (1 + u.areaDeEfeito * 0.12) * (char === 'francis' ? 1.15 : 1.0);
    const dmg =
      this.getEffectiveBaseDamage() *
      (char === 'martins' || char === 'francis' ? 1.12 : 1.0);
    const orbSpeedScale = this.getOrbSpeedMultiplier();
    const elyDrain = char === 'ely' ? 5 : 0;

    if (char === 'biel') {
      if (skill === 'bolaDeFogo') {
        const seedIdx = this.orbs.findIndex(
          (o) => o.kind === 'herbario_seed' && (o.ownerId ?? 'local') === 'local',
        );
        if (seedIdx >= 0) {
          const [activeSeed] = this.orbs.splice(seedIdx, 1);
          this.biel.yaw = yaw;
          this.biel.castAnimTimer = 0.36;
          this.germinateBielSeed(activeSeed, { nx, nz });
          this.events.push({
            type: 'BielSkillCast',
            skill,
            character: char,
            variant: 'recast',
            x: this.biel.x,
            z: this.biel.z,
            targetX: activeSeed.x + nx * 4,
            targetZ: activeSeed.z + nz * 4,
            yaw,
            radius: activeSeed.germinationRadius,
            inSewer: this.biel.inSewer,
          });
          return true;
        }
        if ((this.biel.bielSkillCooldowns[skill] ?? 0) > 0) return false;
        this.biel.yaw = yaw;
        this.biel.castAnimTimer = 0.44;
        const germRadius = 2.9 * areaMult;
        this.orbs.push({
          id: this.allocId(),
          kind: 'herbario_seed',
          ownerId: 'local',
          x: this.biel.x + nx * 0.9,
          y: 1.05,
          z: this.biel.z + nz * 0.9,
          vx: nx * 14.5 * orbSpeedScale,
          vz: nz * 14.5 * orbSpeedScale,
          damage: dmg * 1.38,
          ttl: 0.78 * rangeMult * durMult,
          pierceLeft: 99,
          ricochetLeft: 0,
          hitIds: [],
          extraRadius: 0.52,
          stopsOnChampionOnly: true,
          germinating: false,
          germinationTimer: 0.34,
          germinationRadius: germRadius,
          portalEmpowered: false,
          portalCrossed: false,
          inSewer: this.biel.inSewer,
        });
        this.events.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          variant: 'cast',
          x: this.biel.x,
          z: this.biel.z,
          targetX: this.biel.x + nx * 10,
          targetZ: this.biel.z + nz * 10,
          yaw,
          radius: germRadius,
          inSewer: this.biel.inSewer,
        });
        return true;
      }

      if (skill === 'estacaDeGelo') {
        const existingPending = this.bielPortals.find(
          (p) => p.ownerId === 'local' && p.awaitingB && Boolean(p.inSewer) === Boolean(this.biel.inSewer),
        );
        const maxDist = 10.5 * rangeMult;
        const dist =
          targetDist !== undefined
            ? Math.min(maxDist, Math.max(1.2, targetDist))
            : Math.min(maxDist, 6.0);
        const [rawX, rawZ] = this.constrainPosition(
          this.biel.x + nx * dist,
          this.biel.z + nz * dist,
        );
        if (existingPending) {
          let bx = rawX;
          let bz = rawZ;
          if (Math.hypot(bx - existingPending.ax, bz - existingPending.az) < 1.8) {
            [bx, bz] = this.constrainPosition(
              existingPending.ax + nx * 2.2,
              existingPending.az + nz * 2.2,
            );
          }
          const linkedDuration = 8.5 * durMult;
          existingPending.bx = bx;
          existingPending.bz = bz;
          existingPending.awaitingB = false;
          existingPending.ttl = linkedDuration;
          existingPending.maxTtl = linkedDuration;
          this.biel.yaw = yaw;
          this.biel.castAnimTimer = 0.44;
          this.biel.bielSkillCooldowns.estacaDeGelo = this.getBielSkillMaxCooldowns().estacaDeGelo;
          this.events.push({
            type: 'BielPortalPlaced',
            step: 'B',
            ax: existingPending.ax,
            az: existingPending.az,
            bx,
            bz,
            inSewer: this.biel.inSewer,
          });
          this.events.push({
            type: 'BielSkillCast',
            skill,
            character: char,
            variant: 'stepB',
            x: this.biel.x,
            z: this.biel.z,
            targetX: bx,
            targetZ: bz,
            yaw,
            duration: linkedDuration,
            inSewer: this.biel.inSewer,
          });
          return true;
        }
        if ((this.biel.bielSkillCooldowns[skill] ?? 0) > 0) return false;
        this.bielPortals = this.bielPortals.filter((p) => p.ownerId !== 'local');
        this.bielPortals.push({
          ownerId: 'local',
          inSewer: this.biel.inSewer,
          ax: rawX,
          az: rawZ,
          awaitingB: true,
          ttl: 7.5,
          maxTtl: 7.5,
        });
        this.biel.yaw = yaw;
        this.biel.castAnimTimer = 0.42;
        this.events.push({
          type: 'BielPortalPlaced',
          step: 'A',
          ax: rawX,
          az: rawZ,
          inSewer: this.biel.inSewer,
        });
        this.events.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          variant: 'stepA',
          x: this.biel.x,
          z: this.biel.z,
          targetX: rawX,
          targetZ: rawZ,
          yaw,
          duration: 7.5,
          inSewer: this.biel.inSewer,
        });
        return true;
      }

      if (skill === 'laminaDeAgua') {
        const hasPendingTemporal = this.enemies.some(
          (e) =>
            e.hp > 0 &&
            e.bielTemporalMark?.ownerId === 'local' &&
            e.bielTemporalMark.remaining > 0,
        );
        if (hasPendingTemporal) {
          this.biel.yaw = yaw;
          this.biel.castAnimTimer = 0.36;
          this.resolveTemporalSnapback('local');
          this.events.push({
            type: 'BielSkillCast',
            skill,
            character: char,
            variant: 'recast',
            x: this.biel.x,
            z: this.biel.z,
            targetX: this.biel.x + nx * 4,
            targetZ: this.biel.z + nz * 4,
            yaw,
            inSewer: this.biel.inSewer,
          });
          return true;
        }
        if ((this.biel.bielSkillCooldowns[skill] ?? 0) > 0) return false;
        const maxDist = 9.5 * rangeMult;
        const dist =
          targetDist !== undefined
            ? Math.min(maxDist, Math.max(0.8, targetDist))
            : Math.min(maxDist, 5.5);
        const [cx, cz] = this.constrainPosition(
          this.biel.x + nx * dist,
          this.biel.z + nz * dist,
        );
        const radius = 3.4 * areaMult;
        const markDuration = 3.0 * durMult;

        let twinCenter: { x: number; z: number } | undefined;
        const linkedPortal = this.bielPortals.find(
          (p) =>
            p.ownerId === 'local' &&
            !p.awaitingB &&
            p.bx !== undefined &&
            p.bz !== undefined &&
            Boolean(p.inSewer) === Boolean(this.biel.inSewer),
        );
        if (linkedPortal && linkedPortal.bx !== undefined && linkedPortal.bz !== undefined) {
          if (Math.hypot(linkedPortal.ax - cx, linkedPortal.az - cz) <= radius + 1.0) {
            twinCenter = { x: linkedPortal.bx, z: linkedPortal.bz };
          } else if (Math.hypot(linkedPortal.bx - cx, linkedPortal.bz - cz) <= radius + 1.0) {
            twinCenter = { x: linkedPortal.ax, z: linkedPortal.az };
          }
        }

        this.biel.yaw = yaw;
        this.biel.castAnimTimer = 0.46;
        this.biel.bielSkillCooldowns.laminaDeAgua = this.getBielSkillMaxCooldowns().laminaDeAgua;

        for (const enemy of this.enemies) {
          if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(this.biel.inSewer)) continue;
          const hitMain = Math.hypot(enemy.x - cx, enemy.z - cz) <= radius + enemy.radius;
          const hitTwin = twinCenter
            ? Math.hypot(enemy.x - twinCenter.x, enemy.z - twinCenter.z) <=
              radius * 0.9 + enemy.radius
            : false;
          if (!hitMain && !hitTwin) continue;
          const dealt = this.computeHitDamage(enemy, dmg * 1.15);
          enemy.hp -= dealt;
          enemy.hitFlash = 1.0;
          this.applyLifesteal(dealt);
          enemy.bielTemporalMark = {
            ownerId: 'local',
            recordX: enemy.x,
            recordZ: enemy.z,
            remaining: markDuration,
            duration: markDuration,
            inSewer: enemy.inSewer,
          };
          this.applyBielAnnotationAndCorrelation(enemy, 'instante', dmg);
          this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
        }

        this.events.push({
          type: 'BielTemporalCast',
          x: cx,
          z: cz,
          radius,
          duration: markDuration,
          twinX: twinCenter?.x,
          twinZ: twinCenter?.z,
          inSewer: this.biel.inSewer,
        });
        this.events.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          variant: 'cast',
          x: this.biel.x,
          z: this.biel.z,
          targetX: cx,
          targetZ: cz,
          yaw,
          radius,
          duration: markDuration,
          inSewer: this.biel.inSewer,
        });
        return true;
      }

      // skill === 'chuvaDePedras' -> R: Axioma da Realidade
      if ((this.biel.bielSkillCooldowns[skill] ?? 0) > 0) return false;
      const maxDist = 10.5 * rangeMult;
      const dist =
        targetDist !== undefined
          ? Math.min(maxDist, Math.max(0.8, targetDist))
          : Math.min(maxDist, 6.0);
      const [cx, cz] = this.constrainPosition(
        this.biel.x + nx * dist,
        this.biel.z + nz * dist,
      );
      const radius = 5.8 * areaMult;
      const duration = 2.5;
      this.biel.yaw = yaw;
      this.biel.castAnimTimer = 0.62;
      this.biel.bielSkillCooldowns.chuvaDePedras = this.getBielSkillMaxCooldowns().chuvaDePedras;
      this.bielAxiomZones.push({
        id: this.allocId(),
        ownerId: 'local',
        x: cx,
        z: cz,
        radius,
        timer: duration,
        duration,
        damage: dmg,
        inSewer: this.biel.inSewer,
      });
      this.events.push({
        type: 'BielSkillCast',
        skill,
        character: char,
        x: this.biel.x,
        z: this.biel.z,
        targetX: cx,
        targetZ: cz,
        yaw,
        radius,
        duration,
        inSewer: this.biel.inSewer,
      });
      return true;
    }

    if (char === 'francis') {
      const col = this.biel.francisColossus;
      const cdrScale = this.getEffectiveCdrScale();

      // Controle remoto ativo do Colosso: Q/W/E usam habilidades do Colosso, R recolhe imediatamente
      if (col?.active) {
        if (skill === 'chuvaDePedras') {
          this.recallFrancisColossus(false);
          this.events.push({
            type: 'BielSkillCast',
            skill,
            character: char,
            variant: 'recast',
            x: this.biel.x,
            z: this.biel.z,
            targetX: this.biel.x,
            targetZ: this.biel.z,
            yaw: this.biel.yaw,
            inSewer: this.biel.inSewer,
          });
          return true;
        }
        if (!col.skillCooldowns) {
          col.skillCooldowns = { bolaDeFogo: 0, estacaDeGelo: 0, laminaDeAgua: 0 };
        }
        if ((col.skillCooldowns[skill] ?? 0) > 0) return false;

        col.yaw = yaw;
        const colDmg = dmg * 1.15 + col.maxHp * 0.05;

        if (skill === 'bolaDeFogo') {
          // Q do Colosso — Punho da Ruína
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
              const isCenter = d <= innerRadius + enemy.radius * 0.4;
              const dealt = this.computeHitDamage(enemy, colDmg * (isCenter ? 1.65 : 1.15));
              enemy.hp -= dealt;
              enemy.hitFlash = 1.0;
              enemy.slowTimer = Math.max(enemy.slowTimer ?? 0, 1.6 * durMult);
              if (!(this.devTestMode && this.devEnemiesPassive)) {
                const kb = enemy.isBoss ? 0.65 : 2.25;
                const kLen = Math.max(0.01, Math.hypot(enemy.x - col.x, enemy.z - col.z));
                enemy.x += ((enemy.x - col.x) / kLen) * kb;
                enemy.z += ((enemy.z - col.z) / kLen) * kb;
              }
              this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
            }
          }
          this.events.push({
            type: 'FrancisColossusPunch',
            x: slamX,
            z: slamZ,
            yaw,
            isQuake: true,
            radius: outerRadius,
            inSewer: col.inSewer,
          });
          this.events.push({
            type: 'BielSkillCast',
            skill,
            character: char,
            x: col.x,
            z: col.z,
            targetX: slamX,
            targetZ: slamZ,
            yaw,
            radius: outerRadius,
            inSewer: col.inSewer,
          });
          return true;
        }

        if (skill === 'estacaDeGelo') {
          // W do Colosso — Fortaleza Viva
          col.skillCooldowns.estacaDeGelo = Number((6.5 * cdrScale).toFixed(1));
          col.castAnimTimer = 0.44;
          col.castSkillKind = 'estacaDeGelo';
          col.castAnimDuration = 0.44;
          const shieldAmt = Math.round(col.maxHp * 0.24 + u.escudo * 16);
          col.maxShield = shieldAmt;
          col.shield = shieldAmt;
          col.fortalezaTimer = 4.0 * durMult;
          this.events.push({
            type: 'FrancisColossusFortress',
            x: col.x,
            z: col.z,
            radius: 3.2,
            inSewer: col.inSewer,
          });
          this.events.push({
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
            inSewer: col.inSewer,
          });
          return true;
        }

        // E do Colosso — Passos da Montanha
        col.skillCooldowns.laminaDeAgua = Number((5.5 * cdrScale).toFixed(1));
        col.castAnimTimer = 0.44;
        col.castSkillKind = 'laminaDeAgua';
        col.castAnimDuration = 0.44;
        col.dashTimer = 0.42;
        col.dashVx = nx * 16.5;
        col.dashVz = nz * 16.5;
        this.francisColossusDashHitIds = [];
        this.events.push({
          type: 'FrancisColossusDash',
          x: col.x,
          z: col.z,
          yaw,
          inSewer: col.inSewer,
        });
        this.events.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          x: col.x,
          z: col.z,
          targetX: col.x + nx * 6.5,
          targetZ: col.z + nz * 6.5,
          yaw,
          inSewer: col.inSewer,
        });
        return true;
      }

      if ((this.biel.bielSkillCooldowns[skill] ?? 0) > 0) return false;
      this.biel.yaw = yaw;
      this.biel.bielSkillCooldowns[skill] = this.getBielSkillMaxCooldowns()[skill];

      if (skill === 'bolaDeFogo') {
        // Q — Impacto Sísmico
        this.biel.castAnimTimer = 0.5;
        const reach = 5.8 * areaMult;
        const cosHalfAngle = Math.cos((48 * Math.PI) / 180);
        let hitCount = 0;
        let hitBoss = false;
        for (const enemy of this.enemies) {
          if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(this.biel.inSewer)) continue;
          const dx = enemy.x - this.biel.x;
          const dz = enemy.z - this.biel.z;
          const dist = Math.hypot(dx, dz);
          if (dist <= reach + enemy.radius) {
            const dot = dist > 0.01 ? (dx / dist) * nx + (dz / dist) * nz : 1.0;
            if (dot >= cosHalfAngle || dist <= 1.65 + enemy.radius * 0.4) {
              const isCenter = dist <= 2.75 + enemy.radius * 0.35 || dot >= 0.94;
              const dealt = this.computeHitDamage(
                enemy,
                (dmg * 1.15 + this.biel.maxHp * 0.04) * (isCenter ? 1.75 : 1.2),
              );
              enemy.hp -= dealt;
              enemy.hitFlash = 1.0;
              enemy.slowTimer = Math.max(enemy.slowTimer ?? 0, 1.8 * durMult);
              this.applyLifesteal(dealt);
              this.applyEnemyDot(enemy);
              hitCount += 1;
              if (enemy.isBoss) hitBoss = true;
              this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
            }
          }
        }
        if (hitCount > 0) {
          const gain = hitBoss ? 3 : 2;
          this.biel.francisGraniteStacks = Math.min(
            FRANCIS_MAX_GRANITE_STACKS,
            (this.biel.francisGraniteStacks ?? 0) + gain,
          );
        }
        this.events.push({
          type: 'FrancisSeismicSlam',
          x: this.biel.x,
          z: this.biel.z,
          yaw,
          reach,
          inSewer: this.biel.inSewer,
        });
        this.events.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          x: this.biel.x,
          z: this.biel.z,
          targetX: this.biel.x + nx * reach,
          targetZ: this.biel.z + nz * reach,
          yaw,
          radius: reach,
          inSewer: this.biel.inSewer,
        });
        return true;
      }

      if (skill === 'estacaDeGelo') {
        // W — Pele da Montanha
        this.biel.castAnimTimer = 0.44;
        const shieldAmt = Math.round(this.biel.maxHp * 0.26 + 22 + u.escudo * 12);
        this.biel.francisMountainShield = shieldAmt;
        this.biel.francisMountainSkinTimer = 4.5 * durMult;
        this.events.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          x: this.biel.x,
          z: this.biel.z,
          targetX: this.biel.x,
          targetZ: this.biel.z,
          yaw,
          radius: 3.8 * areaMult,
          duration: this.biel.francisMountainSkinTimer,
          inSewer: this.biel.inSewer,
        });
        return true;
      }

      if (skill === 'laminaDeAgua') {
        // E — Investida Tectônica
        this.biel.castAnimTimer = 0.42;
        const dashSpd = 21.5 * (1 + Math.min(0.35, u.impulso * 0.05));
        this.francisTectonicDash = {
          timer: 0.35,
          vx: nx * dashSpd,
          vz: nz * dashSpd,
          yaw,
          hitIds: [],
          dmg: dmg + this.biel.maxHp * 0.04,
        };
        this.events.push({
          type: 'HeroDash',
          character: char,
          x: this.biel.x,
          z: this.biel.z,
          yaw,
          inSewer: this.biel.inSewer,
        });
        this.events.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          x: this.biel.x,
          z: this.biel.z,
          targetX: this.biel.x + nx * 7.5,
          targetZ: this.biel.z + nz * 7.5,
          yaw,
          inSewer: this.biel.inSewer,
        });
        return true;
      }

      // R — Despertar do Colosso
      // Mantém R pronto para reativação (recolher), iniciando recarga ao encerrar o Colosso
      this.biel.bielSkillCooldowns.chuvaDePedras = 0;
      this.francisTectonicDash = null;
      this.biel.castAnimTimer = 0.65;
      const baseProfileHp = CHARACTERS.francis.baseHp;
      const bonusHp = Math.max(0, this.biel.maxHp - baseProfileHp);
      const curHpRatio = Math.max(
        0.05,
        Math.min(1, this.biel.hp / Math.max(1, this.biel.maxHp)),
      );
      this.biel.maxHp = baseProfileHp;
      this.biel.hp = this.devTestMode && this.devInvincible
        ? baseProfileHp
        : Math.max(1, Math.min(baseProfileHp, Math.round(baseProfileHp * curHpRatio)));

      const spawnDist = 2.4;
      const [colX, colZ] = this.constrainActorPosition(
        this.biel.x,
        this.biel.z,
        this.biel.x + nx * spawnDist,
        this.biel.z + nz * spawnDist,
        Boolean(this.biel.inSewer),
      );
      const colossusMaxHp = Math.round(baseProfileHp * 1.45 + bonusHp * 2.0 + u.poderArcano * 15);
      const mountainActive = (this.biel.francisMountainSkinTimer ?? 0) > 0;
      const mountainCarryShield = Math.round(this.biel.francisMountainShield ?? 0);
      this.biel.francisMountainShield = 0;
      this.biel.francisMountainSkinTimer = 0;
      const duration = FRANCIS_COLOSSUS_DURATION * durMult;

      this.biel.francisColossus = {
        active: true,
        ownerId: 'local',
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
        inSewer: this.biel.inSewer,
      };
      this.events.push({
        type: 'FrancisColossusAwaken',
        x: this.biel.x,
        z: this.biel.z,
        colossusX: colX,
        colossusZ: colZ,
        inSewer: this.biel.inSewer,
      });
      this.events.push({
        type: 'BielSkillCast',
        skill,
        character: char,
        variant: 'cast',
        x: this.biel.x,
        z: this.biel.z,
        targetX: colX,
        targetZ: colZ,
        yaw,
        radius: 3.6,
        duration,
        inSewer: this.biel.inSewer,
      });
      return true;
    }

    if (char === 'martins') {
      if (skill === 'bolaDeFogo') {
        // Q — Sequência de Capoeira (recast acelera o próximo golpe)
        if (this.martinsCapoeira) {
          const cap = this.martinsCapoeira;
          const execStep = cap.nextStep;
          cap.yaw = yaw;
          cap.accelerated = true;
          cap.bonusGranted = this.executeMartinsCapoeiraStep(
            execStep,
            yaw,
            true,
            cap.hitCounts,
            cap.bonusGranted,
          );
          if (execStep === 2) {
            cap.nextStep = 3;
            cap.timer = 0.14;
            this.biel.martinsCapoeiraStep = 2;
          } else {
            this.martinsCapoeira = null;
            this.biel.martinsCapoeiraStep = 0;
          }
          this.events.push({
            type: 'BielSkillCast',
            skill,
            character: char,
            variant: 'recast',
            x: this.biel.x,
            z: this.biel.z,
            targetX: this.biel.x + nx * 3.0,
            targetZ: this.biel.z + nz * 3.0,
            yaw,
            inSewer: this.biel.inSewer,
          });
          return true;
        }
        if ((this.biel.bielSkillCooldowns[skill] ?? 0) > 0) return false;
        this.biel.bielSkillCooldowns[skill] = this.getBielSkillMaxCooldowns()[skill];
        const hitCounts: Record<number, number> = {};
        const bonusGranted = this.executeMartinsCapoeiraStep(1, yaw, false, hitCounts, false);
        this.martinsCapoeira = {
          nextStep: 2,
          timer: 0.26,
          accelerated: false,
          yaw,
          hitCounts,
          bonusGranted,
          inSewer: this.biel.inSewer,
        };
        this.biel.martinsCapoeiraStep = 1;
        this.events.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          variant: 'cast',
          x: this.biel.x,
          z: this.biel.z,
          targetX: this.biel.x + nx * 3.0,
          targetZ: this.biel.z + nz * 3.0,
          yaw,
          inSewer: this.biel.inSewer,
        });
        return true;
      }

      if (skill === 'estacaDeGelo') {
        // W — Guarda de Ferro + Contra-ataque em reativação
        const counterReady =
          Boolean(this.biel.martinsGuardBlocked) &&
          (this.biel.martinsGuardCounterTimer ?? 0) > 0;
        if (counterReady) {
          this.biel.martinsGuardTimer = 0;
          this.biel.martinsGuardBlocked = false;
          this.biel.martinsGuardCounterTimer = 0;
          this.biel.yaw = yaw;
          this.biel.castAnimTimer = 0.48;
          this.biel.martinsLastStrikeForm = 'soco';
          const reach = 3.55 * (1 + u.alcance * 0.1) * areaMult;
          let counterHits = 0;
          for (const enemy of this.enemies) {
            if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(this.biel.inSewer)) continue;
            const dx = enemy.x - this.biel.x;
            const dz = enemy.z - this.biel.z;
            const d = Math.hypot(dx, dz);
            const dot = d > 0.01 ? (dx / d) * nx + (dz / d) * nz : 1.0;
            if (d <= reach + enemy.radius && dot >= -0.05) {
              const dealt = this.computeHitDamage(enemy, dmg * 2.15);
              enemy.hp -= dealt;
              enemy.hitFlash = 1.0;
              this.applyLifesteal(dealt);
              this.applyEnemyDot(enemy);
              if (!(this.devTestMode && this.devEnemiesPassive)) {
                const kb = enemy.isBoss ? 0.55 : 1.75;
                enemy.x += nx * kb;
                enemy.z += nz * kb;
              }
              counterHits += 1;
              this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
            }
          }
          if (counterHits > 0) {
            this.biel.martinsCadenceStacks = Math.min(
              MARTINS_MAX_CADENCE_STACKS,
              (this.biel.martinsCadenceStacks ?? 0) + 2,
            );
            this.biel.martinsCadenceTimer = MARTINS_CADENCE_HOLD_DURATION;
          }
          this.events.push({
            type: 'MartinsGuardCounter',
            x: this.biel.x + nx * 1.25,
            z: this.biel.z + nz * 1.25,
            yaw,
            radius: reach,
            inSewer: this.biel.inSewer,
          });
          this.events.push({
            type: 'BielSkillCast',
            skill,
            character: char,
            variant: 'recast',
            x: this.biel.x,
            z: this.biel.z,
            targetX: this.biel.x + nx * reach,
            targetZ: this.biel.z + nz * reach,
            yaw,
            radius: reach,
            inSewer: this.biel.inSewer,
          });
          return true;
        }
        if ((this.biel.bielSkillCooldowns[skill] ?? 0) > 0) return false;
        this.biel.bielSkillCooldowns[skill] = this.getBielSkillMaxCooldowns()[skill];
        this.biel.yaw = yaw;
        this.biel.castAnimTimer = 0.36;
        const guardDur = MARTINS_GUARD_DURATION * durMult;
        this.biel.martinsGuardTimer = guardDur;
        this.biel.martinsGuardBlocked = false;
        this.biel.martinsGuardCounterTimer = 0;
        this.events.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          variant: 'cast',
          x: this.biel.x,
          z: this.biel.z,
          targetX: this.biel.x + nx * 2.2,
          targetZ: this.biel.z + nz * 2.2,
          yaw,
          duration: guardDur,
          inSewer: this.biel.inSewer,
        });
        return true;
      }

      if (skill === 'laminaDeAgua') {
        // E — Passo Entre Mundos (único teleporte de Martins)
        if ((this.biel.bielSkillCooldowns[skill] ?? 0) > 0) return false;
        this.biel.bielSkillCooldowns[skill] = this.getBielSkillMaxCooldowns()[skill];
        this.biel.yaw = yaw;
        this.biel.castAnimTimer = 0.42;
        const maxDist = 8.5 * rangeMult;
        const dist =
          targetDist !== undefined
            ? Math.min(maxDist, Math.max(1.2, targetDist))
            : Math.min(maxDist, 6.2);
        const fromX = this.biel.x;
        const fromZ = this.biel.z;
        const [toX, toZ] = this.constrainPosition(fromX + nx * dist, fromZ + nz * dist);
        this.biel.x = toX;
        this.biel.z = toZ;
        this.biel.velX = 0;
        this.biel.velZ = 0;

        const waveRadius = 3.2 * areaMult;
        let nearEnemy = false;
        for (const enemy of this.enemies) {
          if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(this.biel.inSewer)) continue;
          const d = Math.hypot(enemy.x - toX, enemy.z - toZ);
          if (d <= waveRadius + enemy.radius) {
            const dealt = this.computeHitDamage(enemy, dmg * 0.72);
            enemy.hp -= dealt;
            enemy.hitFlash = 1.0;
            this.applyLifesteal(dealt);
            this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
          }
          if (d <= 4.8 * areaMult + enemy.radius) {
            nearEnemy = true;
          }
        }
        if (nearEnemy) {
          this.biel.martinsStepReachBuffTimer = MARTINS_STEP_REACH_DURATION * durMult;
        }
        // Preserva cargas existentes (inclusive 5 cargas para ataque fortalecido imediato)
        if ((this.biel.martinsCadenceStacks ?? 0) > 0) {
          this.biel.martinsCadenceTimer = Math.max(
            this.biel.martinsCadenceTimer ?? 0,
            MARTINS_CADENCE_HOLD_DURATION,
          );
        }

        this.events.push({
          type: 'MartinsWorldStep',
          fromX,
          fromZ,
          toX,
          toZ,
          yaw,
          waveRadius,
          rangeBuffed: nearEnemy,
          inSewer: this.biel.inSewer,
        });
        this.events.push({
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
          inSewer: this.biel.inSewer,
        });
        return true;
      }

      // R — Roda de Combate
      if ((this.biel.bielSkillCooldowns[skill] ?? 0) > 0) return false;
      this.biel.bielSkillCooldowns[skill] = this.getBielSkillMaxCooldowns()[skill];
      this.biel.yaw = yaw;
      this.biel.castAnimTimer = 0.55;
      const empowered =
        (this.biel.martinsCadenceStacks ?? 0) >= MARTINS_MAX_CADENCE_STACKS;
      const duration = MARTINS_RODA_DURATION * durMult;
      this.martinsRoda = {
        timer: duration,
        duration,
        stepTimer: 0.04,
        stepIndex: 0,
        empowered,
        yaw,
        targetDx: nx,
        targetDz: nz,
        inSewer: this.biel.inSewer,
      };
      this.biel.martinsUltTimer = duration;
      this.biel.martinsUltEmpowered = empowered;
      this.events.push({
        type: 'BielSkillCast',
        skill,
        character: char,
        variant: 'cast',
        x: this.biel.x,
        z: this.biel.z,
        targetX: this.biel.x + nx * 3.8,
        targetZ: this.biel.z + nz * 3.8,
        yaw,
        radius: (empowered ? 5.2 : 3.8) * areaMult,
        duration,
        inSewer: this.biel.inSewer,
      });
      return true;
    }

    if (char === 'taiga') {
      const tigerForm = Boolean(this.biel.taigaTigerForm);
      const maxCds = this.getBielSkillMaxCooldowns();
      const baseDmg = this.getEffectiveBaseDamage();

      if (!tigerForm) {
        if (skill === 'bolaDeFogo') {
          // Forma Humana Q — Corte Incandescente
          const recastReady = (this.biel.taigaQRecastTimer ?? 0) > 0;
          if (!recastReady && (this.biel.bielSkillCooldowns[skill] ?? 0) > 0) return false;
          const step: 1 | 2 = recastReady ? 2 : 1;
          if (recastReady) {
            this.biel.taigaQRecastTimer = 0;
            this.biel.bielSkillCooldowns[skill] = maxCds[skill];
          } else {
            this.biel.taigaQRecastTimer = TAIGA_Q_RECAST_WINDOW * durMult;
            this.biel.bielSkillCooldowns[skill] = 0;
          }
          this.biel.yaw = yaw;
          this.biel.castAnimTimer = 0.36;
          const radius = 3.85 * areaMult;
          const innerDualR = radius * 0.76;
          const burnDps = Math.max(10 + baseDmg * 0.28, (4 + u.danoContinuo * 4.5) * (1 + u.poderArcano * 0.08));
          const burnDur = 3.2 * durMult;
          let doubleHitCount = 0;

          for (const enemy of this.enemies) {
            if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(this.biel.inSewer)) continue;
            const dx = enemy.x - this.biel.x;
            const dz = enemy.z - this.biel.z;
            const dist = Math.hypot(dx, dz);
            if (dist <= radius + enemy.radius) {
              const dot = dist > 0.01 ? (dx / dist) * nx + (dz / dist) * nz : 1.0;
              const hitBothBlades = dist <= innerDualR + enemy.radius * 0.45 && dot >= -0.25;
              const totalMult = hitBothBlades ? 1.95 : 1.35; // Físico + Mágico + bônus de duas lâminas
              if (hitBothBlades) doubleHitCount += 1;
              const dealt = this.computeHitDamage(enemy, dmg * totalMult);
              enemy.hp -= dealt;
              enemy.hitFlash = 1.0;
              enemy.dotTimer = Math.max(enemy.dotTimer ?? 0, burnDur);
              enemy.dotDps = Math.max(enemy.dotDps ?? 0, burnDps);
              this.applyLifesteal(dealt);
              this.recordTaigaEnemyDamage(
                enemy,
                (dist <= 3.6 + enemy.radius ? TAIGA_ESSENCE_MELEE : TAIGA_ESSENCE_RANGED) +
                  (enemy.isBoss ? TAIGA_ESSENCE_BOSS_BONUS : 0),
              );
              this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
            }
          }

          this.events.push({
            type: 'TaigaIncandescentSlash',
            step,
            x: this.biel.x,
            z: this.biel.z,
            yaw,
            radius,
            doubleHitCount,
            inSewer: this.biel.inSewer,
          });
          this.events.push({
            type: 'BielSkillCast',
            skill,
            character: char,
            variant: step === 2 ? 'recast' : 'cast',
            x: this.biel.x,
            z: this.biel.z,
            targetX: this.biel.x + nx * radius,
            targetZ: this.biel.z + nz * radius,
            yaw,
            radius,
            inSewer: this.biel.inSewer,
          });
          return true;
        }

        if (skill === 'estacaDeGelo') {
          // Forma Humana W — Bênção da Guardiã
          const guardActive =
            (this.biel.taigaGuardTimer ?? 0) > 0 && (this.biel.taigaGuardShield ?? 0) > 0;
          if (guardActive) {
            this.biel.yaw = yaw;
            this.biel.castAnimTimer = 0.34;
            this.detonateTaigaGuardianBlessing();
            this.events.push({
              type: 'BielSkillCast',
              skill,
              character: char,
              variant: 'recast',
              x: this.biel.x,
              z: this.biel.z,
              targetX: this.biel.x,
              targetZ: this.biel.z,
              yaw,
              radius: 4.15 * areaMult,
              inSewer: this.biel.inSewer,
            });
            return true;
          }
          if ((this.biel.bielSkillCooldowns[skill] ?? 0) > 0) return false;
          this.biel.bielSkillCooldowns[skill] = 0;
          this.biel.yaw = yaw;
          this.biel.castAnimTimer = 0.36;
          const guardDur = TAIGA_GUARD_DURATION * durMult;
          const guardShield = Math.round(this.biel.maxHp * 0.22 + 20 + u.escudo * 12);
          this.biel.taigaGuardTimer = guardDur;
          this.biel.taigaGuardShield = guardShield;
          this.biel.taigaGuardStoredEnergy = 0;
          this.events.push({
            type: 'BielSkillCast',
            skill,
            character: char,
            variant: 'cast',
            x: this.biel.x,
            z: this.biel.z,
            targetX: this.biel.x,
            targetZ: this.biel.z,
            yaw,
            radius: 4.15 * areaMult,
            duration: guardDur,
            inSewer: this.biel.inSewer,
          });
          return true;
        }

        if (skill === 'laminaDeAgua') {
          // Forma Humana E — Investida Flamejante
          if ((this.biel.bielSkillCooldowns[skill] ?? 0) > 0) return false;
          this.biel.bielSkillCooldowns[skill] = maxCds[skill];
          this.biel.yaw = yaw;
          this.biel.castAnimTimer = 0.34;
          const dashSpd = 24.0 * (1 + Math.min(0.35, u.impulso * 0.04));
          const fireRadius = 1.85 * areaMult;
          const fireDps = 14 + baseDmg * 0.45 + u.danoContinuo * 4.0;
          this.taigaFireZones.push({
            id: this.allocId(),
            ownerId: 'local',
            x: this.biel.x,
            z: this.biel.z,
            radius: fireRadius,
            remaining: 3.2 * durMult,
            tickTimer: 0.15,
            dps: fireDps,
            inSewer: this.biel.inSewer,
          });
          this.taigaFlameDash = {
            timer: 0.26,
            vx: nx * dashSpd,
            vz: nz * dashSpd,
            yaw,
            hitIds: [],
            dmg: dmg * 1.15,
            trailTimer: 0.07,
            anyHit: false,
            inSewer: this.biel.inSewer,
          };
          this.events.push({
            type: 'HeroDash',
            character: char,
            x: this.biel.x,
            z: this.biel.z,
            yaw,
            inSewer: this.biel.inSewer,
          });
          this.events.push({
            type: 'BielSkillCast',
            skill,
            character: char,
            variant: 'cast',
            x: this.biel.x,
            z: this.biel.z,
            targetX: this.biel.x + nx * 6.5,
            targetZ: this.biel.z + nz * 6.5,
            yaw,
            radius: fireRadius,
            inSewer: this.biel.inSewer,
          });
          return true;
        }

        // Forma Humana R — Julgamento Celestial
        if ((this.biel.bielSkillCooldowns[skill] ?? 0) > 0) return false;
        this.biel.bielSkillCooldowns[skill] = maxCds[skill];
        this.biel.yaw = yaw;
        this.biel.castAnimTimer = 0.56;
        const impactX = this.biel.x + nx * 2.35;
        const impactZ = this.biel.z + nz * 2.35;
        const radius = 4.5 * areaMult;
        const centerRadius = 2.35 * areaMult;

        for (const enemy of this.enemies) {
          if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(this.biel.inSewer)) continue;
          const d = Math.hypot(enemy.x - impactX, enemy.z - impactZ);
          if (d <= radius + enemy.radius) {
            const missingRatio = Math.max(
              0,
              Math.min(1, 1 - enemy.hp / Math.max(1, enemy.maxHp)),
            );
            const isCenter = d <= centerRadius + enemy.radius * 0.4;
            const totalMult = 2.15 * (1 + missingRatio * 0.75) * (isCenter ? 1.35 : 1.0);
            const dealt = this.computeHitDamage(enemy, dmg * totalMult);
            enemy.hp -= dealt;
            enemy.hitFlash = 1.0;
            enemy.slowTimer = Math.max(enemy.slowTimer ?? 0, 2.0 * durMult);
            this.applyLifesteal(dealt);
            this.applyEnemyDot(enemy);
            this.recordTaigaEnemyDamage(
              enemy,
              (Math.hypot(enemy.x - this.biel.x, enemy.z - this.biel.z) <= 3.6 + enemy.radius
                ? TAIGA_ESSENCE_MELEE
                : TAIGA_ESSENCE_RANGED) + (enemy.isBoss ? TAIGA_ESSENCE_BOSS_BONUS : 0),
            );
            this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
          }
        }

        this.events.push({
          type: 'TaigaCelestialJudgement',
          x: impactX,
          z: impactZ,
          yaw,
          radius,
          inSewer: this.biel.inSewer,
        });
        this.events.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          variant: 'cast',
          x: this.biel.x,
          z: this.biel.z,
          targetX: impactX,
          targetZ: impactZ,
          yaw,
          radius,
          inSewer: this.biel.inSewer,
        });
        return true;
      }

      // === FORMA DE TIGRESA — PREDADORA ===
      if (skill === 'bolaDeFogo') {
        // Forma Tigresa Q — Garras da Predadora
        if ((this.biel.bielSkillCooldowns[skill] ?? 0) > 0) return false;
        this.biel.bielSkillCooldowns[skill] = maxCds[skill];
        const reach = 3.65 * (1 + u.alcance * 0.1) * areaMult;
        const firstHitIds: number[] = [];
        this.executeTaigaTigerQStep(1, yaw, dmg, reach, firstHitIds);
        this.taigaTigerQPending = {
          timer: 0.18,
          yaw,
          firstHitIds,
          dmg,
          reach: reach * 1.05,
          inSewer: this.biel.inSewer,
        };
        this.events.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          variant: 'cast',
          x: this.biel.x,
          z: this.biel.z,
          targetX: this.biel.x + nx * reach,
          targetZ: this.biel.z + nz * reach,
          yaw,
          radius: reach,
          inSewer: this.biel.inSewer,
        });
        return true;
      }

      if (skill === 'estacaDeGelo') {
        // Forma Tigresa W — Rugido da Divindade
        if ((this.biel.bielSkillCooldowns[skill] ?? 0) > 0 || this.taigaRoarPending) {
          return false;
        }
        this.biel.bielSkillCooldowns[skill] = maxCds[skill];
        this.biel.yaw = yaw;
        this.biel.castAnimTimer = TAIGA_ROAR_WINDUP_DURATION;
        const windupDur = TAIGA_ROAR_WINDUP_DURATION;
        const radius = 4.9 * areaMult;
        this.biel.taigaRoarWindupTimer = windupDur;
        this.taigaRoarPending = {
          timer: windupDur,
          duration: windupDur,
          radius,
          dmg,
          durMult,
          inSewer: this.biel.inSewer,
        };
        this.events.push({
          type: 'TaigaRoarWindup',
          x: this.biel.x,
          z: this.biel.z,
          duration: windupDur,
          inSewer: this.biel.inSewer,
        });
        this.events.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          variant: 'cast',
          x: this.biel.x,
          z: this.biel.z,
          targetX: this.biel.x,
          targetZ: this.biel.z,
          yaw,
          radius,
          duration: windupDur,
          inSewer: this.biel.inSewer,
        });
        return true;
      }

      if (skill === 'laminaDeAgua') {
        // Forma Tigresa E — Salto do Caçador
        if ((this.biel.bielSkillCooldowns[skill] ?? 0) > 0 || this.taigaLeap) return false;
        this.biel.bielSkillCooldowns[skill] = maxCds[skill];
        this.biel.yaw = yaw;
        this.biel.castAnimTimer = TAIGA_LEAP_DURATION;

        const maxDist = 8.8 * rangeMult;
        const dist =
          targetDist !== undefined && Number.isFinite(targetDist)
            ? Math.min(maxDist, Math.max(1.5, targetDist))
            : Math.min(maxDist, 6.8);
        const fromX = this.biel.x;
        const fromZ = this.biel.z;
        const rawTargetX = fromX + nx * dist;
        const rawTargetZ = fromZ + nz * dist;
        const [toX, toZ] = resolveTaigaLeapTrajectory(
          fromX,
          fromZ,
          rawTargetX,
          rawTargetZ,
          {
            inSewer: Boolean(this.biel.inSewer),
            zone2Unlocked: this.zone2Unlocked,
            zone3Unlocked: this.zone3Unlocked,
            zone4Unlocked: this.zone4Unlocked,
          },
          (px, pz, lx, lz) =>
            this.constrainActorPosition(px, pz, lx, lz, Boolean(this.biel.inSewer)),
        );

        const impactRadius = 3.7 * areaMult;
        const castId = this.allocId();
        this.biel.taigaLeapActive = true;
        this.biel.invulnTimer = Math.max(this.biel.invulnTimer ?? 0, 0.18);
        this.taigaLeap = {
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
          inSewer: this.biel.inSewer,
        };
        this.events.push({
          type: 'TaigaHunterLeap',
          fromX,
          fromZ,
          toX,
          toZ,
          yaw,
          radius: impactRadius,
          inSewer: this.biel.inSewer,
        });
        this.events.push({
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
          inSewer: this.biel.inSewer,
        });
        return true;
      }

      // Forma Tigresa R — Execução do Predador
      if ((this.biel.bielSkillCooldowns[skill] ?? 0) > 0 || this.taigaPredatorExec) {
        return false;
      }
      const execRange = 11.5 * rangeMult;
      const aimX =
        this.biel.x + nx * Math.min(execRange, Math.max(2.0, targetDist ?? 6.0));
      const aimZ =
        this.biel.z + nz * Math.min(execRange, Math.max(2.0, targetDist ?? 6.0));
      let bestEnemy: EnemyState | null = null;
      let bestScore = Infinity;
      for (const enemy of this.enemies) {
        if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(this.biel.inSewer)) continue;
        const dPlayer = Math.hypot(enemy.x - this.biel.x, enemy.z - this.biel.z);
        if (dPlayer > execRange + enemy.radius) continue;
        const dAim = Math.hypot(enemy.x - aimX, enemy.z - aimZ);
        const score = dAim * 0.75 + dPlayer * 0.25;
        if (score < bestScore) {
          bestScore = score;
          bestEnemy = enemy;
        }
      }
      if (!bestEnemy) return false;

      this.biel.bielSkillCooldowns[skill] = maxCds[skill];
      const execYaw = Math.atan2(bestEnemy.x - this.biel.x, bestEnemy.z - this.biel.z);
      this.biel.yaw = execYaw;
      this.biel.castAnimTimer = 0.72;
      this.biel.taigaPredatorExecActive = true;
      this.biel.invulnTimer = Math.max(this.biel.invulnTimer ?? 0, 0.35);
      this.taigaPredatorExec = {
        targetId: bestEnemy.id,
        phase: 'pursuit',
        timer: 0.3,
        slashesLeft: 3,
        slashTimer: 0.08,
        dmg,
        yaw: execYaw,
        durMult,
        inSewer: this.biel.inSewer,
      };
      this.events.push({
        type: 'BielSkillCast',
        skill,
        character: char,
        variant: 'cast',
        x: this.biel.x,
        z: this.biel.z,
        targetX: bestEnemy.x,
        targetZ: bestEnemy.z,
        yaw: execYaw,
        radius: 2.8,
        inSewer: this.biel.inSewer,
      });
      return true;
    }

    if ((this.biel.bielSkillCooldowns[skill] ?? 0) > 0) return false;

    this.biel.yaw = yaw;
    this.biel.castAnimTimer = 0.44;
    this.biel.bielSkillCooldowns[skill] = this.getBielSkillMaxCooldowns()[skill];

    let targetX = this.biel.x + nx * 8;
    let targetZ = this.biel.z + nz * 8;
    let castRadius: number | undefined;
    let castDuration: number | undefined;

    if (skill === 'bolaDeFogo') {
      const expRadius = 3.6 * areaMult;
      this.orbs.push({
        id: this.allocId(),
        kind: 'fireball',
        x: this.biel.x + nx * 1.0,
        y: 1.25,
        z: this.biel.z + nz * 1.0,
        vx: nx * 16.5 * orbSpeedScale,
        vz: nz * 16.5 * orbSpeedScale,
        damage: dmg * 1.45,
        ttl: 0.62 * rangeMult * durMult,
        pierceLeft: 0,
        ricochetLeft: 0,
        hitIds: [],
        extraRadius: 0.62 * areaMult,
        explosionRadius: expRadius,
        inSewer: this.biel.inSewer,
        lifestealFlat: elyDrain,
      });
      castRadius = expRadius;
    } else if (skill === 'estacaDeGelo') {
      this.orbs.push({
        id: this.allocId(),
        kind: 'ice_spike',
        x: this.biel.x + nx * 1.0,
        y: 1.2,
        z: this.biel.z + nz * 1.0,
        vx: nx * 24.5 * orbSpeedScale,
        vz: nz * 24.5 * orbSpeedScale,
        damage: dmg * 1.35,
        ttl: 0.48 * rangeMult * durMult,
        pierceLeft: 4 + u.perfuracao,
        ricochetLeft: 0,
        hitIds: [],
        extraRadius: 0.55 * areaMult,
        slowDuration: (char === 'ariana' ? 4.4 : 3.2) * durMult,
        inSewer: this.biel.inSewer,
        lifestealFlat: elyDrain,
      });
    } else if (skill === 'laminaDeAgua') {
      this.orbs.push({
        id: this.allocId(),
        kind: 'water_blade',
        x: this.biel.x + nx * 1.2,
        y: 1.05,
        z: this.biel.z + nz * 1.2,
        vx: nx * 18.0 * orbSpeedScale,
        vz: nz * 18.0 * orbSpeedScale,
        damage: dmg * 1.3,
        ttl: 0.5 * rangeMult * durMult,
        pierceLeft: 99,
        ricochetLeft: 0,
        hitIds: [],
        extraRadius: 1.65 * areaMult,
        knockbackDist: 2.0,
        inSewer: this.biel.inSewer,
        lifestealFlat: elyDrain,
      });
    } else {
      const maxDist = 8.5 * rangeMult;
      const dist =
        targetDist !== undefined
          ? Math.min(maxDist, Math.max(1.5, targetDist))
          : Math.min(maxDist, 6.5);
      const [cx, cz] = this.constrainPosition(
        this.biel.x + nx * dist,
        this.biel.z + nz * dist,
      );
      targetX = cx;
      targetZ = cz;
      const radius = 4.4 * areaMult;
      const duration = 1.45 * durMult;
      const waves = 4;
      const waveInterval = duration / waves;
      this.stoneRainZones.push({
        x: targetX,
        z: targetZ,
        radius,
        damagePerWave: dmg * 0.72,
        wavesLeft: waves,
        waveTimer: 0.2,
        waveInterval,
        inSewer: this.biel.inSewer,
        lifestealFlat: elyDrain,
      });
      castRadius = radius;
      castDuration = duration;
    }

    this.events.push({
      type: 'BielSkillCast',
      skill,
      character: char,
      x: this.biel.x,
      z: this.biel.z,
      targetX,
      targetZ,
      yaw,
      radius: castRadius,
      duration: castDuration,
    });
    return true;
  }

  private detonateFireball(
    x: number,
    z: number,
    radius: number,
    aoeDamage: number,
    skipEnemyId?: number,
    inSewer = false,
    lifestealFlat = 0,
  ): void {
    const u = this.biel.upgrades;
    const burnDur = 3.2 * (1 + u.duracao * 0.12);
    const burnDps =
      (10 + u.danoContinuo * 5 + this.getEffectiveBaseDamage() * 0.35) *
      (1 + u.poderArcano * 0.08);
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(inSewer)) continue;
      const d = Math.hypot(enemy.x - x, enemy.z - z);
      if (d <= radius + enemy.radius) {
        if (enemy.id !== skipEnemyId) {
          const dealt = this.computeHitDamage(enemy, aoeDamage);
          enemy.hp -= dealt;
          enemy.hitFlash = 1.0;
          this.applyLifesteal(dealt);
          if (lifestealFlat > 0) {
            this.biel.hp = Math.min(this.biel.maxHp, this.biel.hp + lifestealFlat);
          }
        }
        enemy.dotTimer = Math.max(enemy.dotTimer ?? 0, burnDur);
        enemy.dotDps = Math.max(enemy.dotDps ?? 0, burnDps);
      }
    }
    this.events.push({ type: 'FireballExploded', x, z, radius });
  }

  public upgradeCost(kind: UpgradeKind): number {
    return getUpgradeCost(this.biel.upgrades, kind);
  }

  public buyUpgrade(kind: UpgradeKind): boolean {
    const cost = this.upgradeCost(kind);
    if (this.biel.gold < cost) return false;
    this.biel.gold -= cost;

    const field = UPGRADE_META[kind].field;
    this.biel.upgrades[field] += 1;

    switch (kind) {
      case 'PoderArcano':
        this.biel.damage += 5 + Math.floor(this.biel.upgrades.poderArcano * 0.8);
        break;
      case 'Cadencia':
        this.biel.fireRate += 0.25;
        break;
      case 'Agilidade':
        this.biel.speed += 0.45;
        break;
      case 'Mochila':
        this.biel.maxCarry += 2;
        break;
      case 'Vitalidade':
        this.biel.maxHp += 20;
        this.biel.hp = Math.min(this.biel.maxHp, this.biel.hp + 20);
        break;
      case 'Escudo':
        this.biel.maxShield = this.biel.upgrades.escudo * 18;
        this.biel.shield = Math.min(
          this.biel.maxShield,
          (this.biel.shield ?? 0) + 18,
        );
        break;
      case 'Ressurgimento':
        this.biel.reviveReady = true;
        break;
      default:
        break;
    }

    const recycleLvl = this.biel.upgrades.reciclagem;
    if (recycleLvl > 0) {
      const chance = Math.min(0.75, recycleLvl * 0.08);
      if (this.nextRand() < chance) {
        const refund = Math.max(1, Math.round(cost * 0.3));
        this.biel.gold += refund;
      }
    }

    if (this.isNearCityAltar() && this.biel.returnPoint !== 'cidade') {
      this.biel.returnPoint = 'cidade';
      this.events.push({ type: 'ReturnPointUpdated', point: 'cidade' });
    }
    this.events.push({ type: 'UpgradePurchased', kind });
    return true;
  }

  public buySkill(skill: BielSkillId): {
    ok: boolean;
    reason?: 'not_at_altar' | 'already_unlocked' | 'no_gold' | 'invalid';
    cost?: number;
  } {
    if (!isValidBielSkillId(skill)) {
      return { ok: false, reason: 'invalid' };
    }
    if (!this.isNearUpgradeLocation()) {
      return { ok: false, reason: 'not_at_altar' };
    }
    const unlocked = sanitizeUnlockedSkills(this.biel.unlockedSkills);
    if (unlocked.includes(skill)) {
      return { ok: false, reason: 'already_unlocked' };
    }
    const cost = getHeroSkillMeta(this.biel.character, skill).cost;
    if (this.biel.gold < cost) {
      return { ok: false, reason: 'no_gold', cost };
    }
    this.biel.gold -= cost;
    unlocked.push(skill);
    this.biel.unlockedSkills = unlocked;

    const equipped = sanitizeEquippedSkills(this.biel.equippedSkills, unlocked);
    if (equipped.length < MAX_EQUIPPED_SKILLS && !equipped.includes(skill)) {
      equipped.push(skill);
    }
    this.biel.equippedSkills = equipped;

    if (this.isNearCityAltar() && this.biel.returnPoint !== 'cidade') {
      this.biel.returnPoint = 'cidade';
      this.events.push({ type: 'ReturnPointUpdated', point: 'cidade' });
    }
    this.events.push({ type: 'SkillPurchased', skill, cost });
    return { ok: true, cost };
  }

  public toggleEquipSkill(skill: BielSkillId): {
    ok: boolean;
    equipped: boolean;
    reason?: 'locked' | 'slots_full' | 'invalid';
  } {
    if (!isValidBielSkillId(skill)) {
      return { ok: false, equipped: false, reason: 'invalid' };
    }
    const unlocked = sanitizeUnlockedSkills(this.biel.unlockedSkills);
    if (!unlocked.includes(skill)) {
      return { ok: false, equipped: false, reason: 'locked' };
    }
    const equipped = sanitizeEquippedSkills(this.biel.equippedSkills, unlocked);
    const idx = equipped.indexOf(skill);
    if (idx >= 0) {
      equipped.splice(idx, 1);
      this.biel.equippedSkills = equipped;
      return { ok: true, equipped: false };
    }
    if (equipped.length >= MAX_EQUIPPED_SKILLS) {
      return { ok: false, equipped: true, reason: 'slots_full' };
    }
    equipped.push(skill);
    this.biel.equippedSkills = equipped;
    return { ok: true, equipped: true };
  }

  public interactWithCitySanctuary(): boolean {
    if (!this.isNearCityAltar()) return false;
    if (this.biel.returnPoint !== 'cidade') {
      this.biel.returnPoint = 'cidade';
      this.events.push({ type: 'ReturnPointUpdated', point: 'cidade' });
      return true;
    }
    return false;
  }

  public sellCarriedDropsAtMarket(): { count: number; goldEarned: number } | null {
    if (this.biel.z > -190.0 || this.biel.carriedDrops.length === 0) {
      return null;
    }
    const count = this.biel.carriedDrops.length;
    const baseGold = this.biel.carriedDrops.reduce(
      (sum, d) => sum + DROP_META[d].gold,
      0,
    );
    const goldEarned = Math.round(baseGold * this.getGoldMultiplier());
    this.biel.carriedDrops = [];
    this.biel.gold += goldEarned;
    this.totalGoldEarned += goldEarned;
    this.events.push({
      type: 'DropsSold',
      count,
      goldEarned,
      atCity: true,
    });
    return { count, goldEarned };
  }

  public applyCityNpcService(
    kind: 'heal' | 'cooldowns' | 'wish',
    healAmount: number,
    goldCost: number,
    buffId?: CityBuffId,
  ): {
    ok: boolean;
    reason?: 'no_gold' | 'already_full';
    healed: number;
    goldSpent: number;
    appliedBuff?: ActiveBuff;
  } {
    if (this.biel.z > -190.0 && !this.biel.inSewer) {
      return { ok: false, healed: 0, goldSpent: 0 };
    }
    const safeCost = Math.max(0, Math.round(goldCost));
    if (this.biel.gold < safeCost) {
      return { ok: false, reason: 'no_gold', healed: 0, goldSpent: 0 };
    }

    const resolvedBuffId: CityBuffId =
      buffId ??
      (kind === 'wish'
        ? 'fonte'
        : kind === 'cooldowns'
          ? 'arcano'
          : safeCost > 0
            ? 'taverna'
            : healAmount > 0
              ? 'padaria'
              : 'templo');
    const buffMeta = CITY_BUFF_META[resolvedBuffId];
    const existingBuff = this.biel.activeBuffs?.find((b) => b.id === resolvedBuffId);
    const buffNeedsRefresh =
      !existingBuff || existingBuff.remaining <= buffMeta.duration * 0.8;

    const needsHeal = this.biel.hp < this.biel.maxHp;
    const cds = this.biel.bielSkillCooldowns;
    const hasSkillCd =
      this.biel.returnCooldown > 0 ||
      (this.biel.dashCooldown ?? 0) > 0 ||
      Boolean(
        cds &&
          (cds.bolaDeFogo > 0 ||
            cds.estacaDeGelo > 0 ||
            cds.laminaDeAgua > 0 ||
            cds.chuvaDePedras > 0),
      );

    if (kind === 'heal' && !needsHeal && !buffNeedsRefresh) {
      return { ok: false, reason: 'already_full', healed: 0, goldSpent: 0 };
    }
    if (kind === 'cooldowns' && !needsHeal && !hasSkillCd && !buffNeedsRefresh) {
      return { ok: false, reason: 'already_full', healed: 0, goldSpent: 0 };
    }
    if (kind === 'wish' && !needsHeal && !buffNeedsRefresh) {
      return { ok: false, reason: 'already_full', healed: 0, goldSpent: 0 };
    }

    this.biel.gold -= safeCost;
    const prevHp = this.biel.hp;
    if (healAmount <= 0) {
      this.biel.hp = this.biel.maxHp;
    } else {
      this.biel.hp = Math.min(this.biel.maxHp, this.biel.hp + healAmount);
    }
    const healed = Math.max(0, Math.round(this.biel.hp - prevHp));

    if (kind === 'cooldowns') {
      this.biel.returnCooldown = 0;
      this.biel.dashCooldown = 0;
      if (this.biel.bielSkillCooldowns) {
        this.biel.bielSkillCooldowns.bolaDeFogo = 0;
        this.biel.bielSkillCooldowns.estacaDeGelo = 0;
        this.biel.bielSkillCooldowns.laminaDeAgua = 0;
        this.biel.bielSkillCooldowns.chuvaDePedras = 0;
      }
    }

    const nextBuff: ActiveBuff = {
      id: resolvedBuffId,
      label: buffMeta.label,
      description: buffMeta.description,
      remaining: buffMeta.duration,
      duration: buffMeta.duration,
    };
    const buffs = (this.biel.activeBuffs ?? []).filter(
      (b) => b.id !== resolvedBuffId,
    );
    buffs.push(nextBuff);
    this.biel.activeBuffs = buffs;

    this.events.push({
      type: 'CityBuffApplied',
      buff: nextBuff,
    });

    return { ok: true, healed, goldSpent: safeCost, appliedBuff: nextBuff };
  }

  public getNearbyChest(maxDist = 2.65): ChestState | null {
    let best: ChestState | null = null;
    let bestDist = maxDist;
    for (const chest of this.chests) {
      if (Boolean(chest.inSewer) !== Boolean(this.biel.inSewer)) continue;
      const d = Math.hypot(this.biel.x - chest.x, this.biel.z - chest.z);
      if (d <= bestDist) {
        bestDist = d;
        best = chest;
      }
    }
    return best;
  }

  public openNearbyChest(): {
    ok: boolean;
    chestId?: string;
    goldEarned?: number;
    dropsCount?: number;
  } {
    const chest = this.getNearbyChest();
    if (!chest || chest.cooldown > 0) return { ok: false };
    const u = this.biel.upgrades;
    const respawnSec = Math.max(25, 65 - u.descoberta * 3.5);
    chest.maxCooldown = respawnSec;
    chest.cooldown = respawnSec;

    const baseGold = chest.tier === 1 ? 24 : chest.tier === 2 ? 52 : 95;
    const goldEarned = Math.round(
      baseGold * (1 + u.descoberta * 0.2) * this.getGoldMultiplier(),
    );
    this.biel.gold += goldEarned;
    this.totalGoldEarned += goldEarned;

    const luckBonus = this.hasBuff('fonte') ? 0.15 : 0;
    const extraDropChance = Math.min(0.85, u.descoberta * 0.14 + luckBonus);
    const dropsCount =
      1 + (u.descoberta >= 2 ? 1 : 0) + (this.nextRand() < extraDropChance ? 1 : 0);

    const baseKind: DropKind =
      chest.tier === 1
        ? 'EssenciaVerde'
        : chest.tier === 2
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
        x: chest.x + Math.cos(ang) * 0.95,
        z: chest.z + Math.sin(ang) * 0.95,
        age: 0,
        inSewer: chest.inSewer,
      });
    }

    this.events.push({
      type: 'ChestOpened',
      chestId: chest.id,
      x: chest.x,
      z: chest.z,
      goldEarned,
      dropsCount,
      inSewer: chest.inSewer,
    });
    return { ok: true, chestId: chest.id, goldEarned, dropsCount };
  }

  public unlockZone2(): boolean {
    if (this.zone2Unlocked) return false;
    if (!this.zone1BossDefeated) return false;
    if (this.biel.gold < ZONE2_UNLOCK_COST) return false;
    this.biel.gold -= ZONE2_UNLOCK_COST;
    this.zone2Unlocked = true;
    this.events.push({ type: 'Zone2Unlocked' });
    return true;
  }

  public unlockZone3(): boolean {
    if (this.zone3Unlocked) return false;
    if (!this.zone2BossDefeated) return false;
    if (this.biel.gold < ZONE3_UNLOCK_COST) return false;
    this.biel.gold -= ZONE3_UNLOCK_COST;
    this.zone3Unlocked = true;
    this.zone2Unlocked = true;
    this.events.push({ type: 'Zone3Unlocked' });
    return true;
  }

  public unlockZone4(): boolean {
    if (this.zone4Unlocked) return false;
    if (!this.zone3BossDefeated) return false;
    if (this.biel.gold < ZONE4_UNLOCK_COST) return false;
    this.biel.gold -= ZONE4_UNLOCK_COST;
    this.zone4Unlocked = true;
    this.zone3Unlocked = true;
    this.zone2Unlocked = true;
    this.events.push({ type: 'Zone4Unlocked' });
    return true;
  }

  public getNearbyNpcId(): NpcId | null {
    let bestId: NpcId | null = null;
    let bestDist = NPC_INTERACT_RADIUS;
    for (const id of NPC_ORDER) {
      const def = NPC_DEFINITIONS[id];
      const d = Math.hypot(this.biel.x - def.x, this.biel.z - def.z);
      if (d <= bestDist) {
        bestDist = d;
        bestId = id;
      }
    }
    return bestId;
  }

  public interactWithNpc(npcId?: NpcId): 'accepted' | 'completed' | null {
    const targetId = npcId ?? this.getNearbyNpcId();
    if (!targetId) return null;
    const def = NPC_DEFINITIONS[targetId];
    const dist = Math.hypot(this.biel.x - def.x, this.biel.z - def.z);
    if (dist > NPC_INTERACT_RADIUS + 0.6) return null;

    const entry = this.quests[targetId];
    if (entry.status === 'available') {
      entry.status = 'active';
      entry.progress = 0;
      this.events.push({
        type: 'QuestAccepted',
        npcId: targetId,
        title: def.questTitle,
      });
      return 'accepted';
    }
    if (entry.status === 'ready') {
      entry.status = 'completed';
      const reward = Math.round(def.rewardGold * this.getGoldMultiplier());
      this.biel.gold += reward;
      this.totalGoldEarned += reward;
      this.events.push({
        type: 'QuestCompleted',
        npcId: targetId,
        title: def.questTitle,
        goldEarned: reward,
      });
      return 'completed';
    }
    const bossDefeated = isZoneBossDefeated(def.zone, {
      zone1BossDefeated: this.zone1BossDefeated,
      zone2BossDefeated: this.zone2BossDefeated,
      zone3BossDefeated: this.zone3BossDefeated,
    });
    if (entry.status === 'completed' && bossDefeated) {
      const exStatus = entry.extraStatus ?? 'available';
      if (exStatus === 'available') {
        entry.extraStatus = 'active';
        entry.extraProgress = 0;
        this.events.push({
          type: 'QuestAccepted',
          npcId: targetId,
          title: def.extraQuestTitle,
        });
        return 'accepted';
      }
      if (exStatus === 'ready') {
        entry.extraStatus = 'completed';
        const reward = Math.round(def.extraRewardGold * this.getGoldMultiplier());
        this.biel.gold += reward;
        this.totalGoldEarned += reward;
        this.events.push({
          type: 'QuestCompleted',
          npcId: targetId,
          title: def.extraQuestTitle,
          goldEarned: reward,
        });
        return 'completed';
      }
    }
    return null;
  }

  public advanceCooldownsOnly(dtRaw: number): void {
    const dt = Math.max(0, Math.min(0.05, dtRaw));
    this.events = [];
    if (this.biel.attackCooldown > 0) {
      this.biel.attackCooldown = Math.max(0, this.biel.attackCooldown - dt);
    }
    if (this.biel.castAnimTimer > 0) {
      this.biel.castAnimTimer = Math.max(0, this.biel.castAnimTimer - dt);
    }
    if (this.biel.hurtFlash > 0) {
      this.biel.hurtFlash = Math.max(0, this.biel.hurtFlash - dt * 3);
    }
    if (this.biel.returnCooldown > 0) {
      this.biel.returnCooldown = Math.max(0, this.biel.returnCooldown - dt);
    }
    if (this.biel.bielSkillCooldowns) {
      for (const skillId of BIEL_SKILL_ORDER) {
        const cur = this.biel.bielSkillCooldowns[skillId] ?? 0;
        if (cur > 0) {
          this.biel.bielSkillCooldowns[skillId] = Math.max(0, cur - dt);
        }
      }
    }
    if ((this.biel.dashCooldown ?? 0) > 0) {
      this.biel.dashCooldown = Math.max(0, (this.biel.dashCooldown ?? 0) - dt);
    }
    if ((this.biel.comboResetTimer ?? 0) > 0) {
      this.biel.comboResetTimer = Math.max(
        0,
        (this.biel.comboResetTimer ?? 0) - dt,
      );
      if (this.biel.comboResetTimer === 0) {
        this.biel.comboStep = 0;
      }
    }
    this.tickActiveBuffs(dt);
    const maxShield = this.biel.upgrades.escudo * 18;
    const buffRegen = this.hasBuff('padaria') ? 1.5 : 0;
    const regen =
      1.2 +
      this.biel.upgrades.vitalidade * 0.4 +
      this.biel.upgrades.regeneracao * 1.4 +
      buffRegen;
    this.biel.hp = Math.min(this.biel.maxHp, this.biel.hp + regen * dt);
    if (maxShield > 0) {
      this.biel.shield = Math.min(maxShield, (this.biel.shield ?? 0) + 3.0 * dt);
    }
  }

  private tickActiveBuffs(dt: number): void {
    if (!this.biel.activeBuffs || this.biel.activeBuffs.length === 0) return;
    const next: ActiveBuff[] = [];
    for (const buff of this.biel.activeBuffs) {
      const rem = buff.remaining - dt;
      if (rem > 0) {
        next.push({ ...buff, remaining: rem });
      }
    }
    this.biel.activeBuffs = next;
  }

  private applyDamageToColossus(rawDamage: number, isHeavyOrBoss: boolean): void {
    const col = this.biel.francisColossus;
    if (!col || !col.active || col.hp <= 0) return;
    if (this.devTestMode && this.devInvincible) return;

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
        this.recallFrancisColossus(true);
      }
    }
  }

  private applyDamageToBiel(
    rawDamage: number,
    isHeavyOrBoss: boolean,
    attackerX?: number,
    attackerZ?: number,
  ): void {
    if (
      (this.devTestMode && this.devInvincible) ||
      (this.biel.invulnTimer ?? 0) > 0 ||
      this.biel.hp <= 0
    ) {
      return;
    }
    const u = this.biel.upgrades;
    const isFrancis = this.biel.character === 'francis';
    const isMartins = this.biel.character === 'martins';
    const isTaiga = this.biel.character === 'taiga';
    const colActive = isFrancis && Boolean(this.biel.francisColossus?.active);

    // Durante controle remoto do Colosso, Francis fica apenas com resistências básicas (sem bônus)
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
      isFrancis && !colActive && (this.biel.francisMountainSkinTimer ?? 0) > 0
        ? 0.68
        : 1.0;
    const taigaGuardActive =
      isTaiga &&
      !this.biel.taigaTigerForm &&
      (this.biel.taigaGuardTimer ?? 0) > 0 &&
      (this.biel.taigaGuardShield ?? 0) > 0;
    const taigaGuardMult = taigaGuardActive ? 1 - TAIGA_GUARD_DR : 1.0;
    const exhaustionMult =
      isFrancis && (this.biel.francisExhaustionTimer ?? 0) > 0 ? 1.4 : 1.0;
    const buffDmgMult = colActive ? 1.0 : this.hasBuff('templo') ? 0.85 : 1.0;

    let dmg = Math.max(
      1,
      rawDamage *
        armorMult *
        resMult *
        mountainResMult *
        taigaGuardMult *
        exhaustionMult *
        buffDmgMult,
    );

    // Guarda de Ferro (W de Martins): bloqueia parcialmente ataques frontais (-60%) e libera contra-ataque; ataques pelas costas não são bloqueados
    if (isMartins && (this.biel.martinsGuardTimer ?? 0) > 0) {
      let isFrontal = true;
      if (attackerX !== undefined && attackerZ !== undefined) {
        const adx = attackerX - this.biel.x;
        const adz = attackerZ - this.biel.z;
        const aLen = Math.hypot(adx, adz);
        if (aLen > 0.01) {
          const fx = Math.sin(this.biel.yaw);
          const fz = Math.cos(this.biel.yaw);
          const dot = (adx / aLen) * fx + (adz / aLen) * fz;
          isFrontal = dot >= 0.05;
        }
      }
      if (isFrontal) {
        dmg = Math.max(1, dmg * 0.4);
        this.biel.martinsGuardBlocked = true;
        this.biel.martinsGuardCounterTimer = MARTINS_GUARD_COUNTER_WINDOW;
        this.events.push({
          type: 'MartinsGuardBlock',
          x: this.biel.x,
          z: this.biel.z,
          yaw: this.biel.yaw,
          inSewer: this.biel.inSewer,
        });
      }
    }

    // Acumula Fragmentos de Granito ao sofrer ataque (fora da forma do Colosso)
    if (isFrancis && !colActive) {
      this.biel.francisGraniteStacks = Math.min(
        FRANCIS_MAX_GRANITE_STACKS,
        (this.biel.francisGraniteStacks ?? 0) + 1,
      );
    }

    // Bênção da Guardiã (W de Taiga): acumula energia divina ao receber dano e absorve no escudo
    if (taigaGuardActive) {
      const taigaShield = this.biel.taigaGuardShield ?? 0;
      const energyGain = Math.max(6, rawDamage * 0.85);
      this.biel.taigaGuardStoredEnergy = Math.min(
        this.biel.maxHp * 1.5,
        (this.biel.taigaGuardStoredEnergy ?? 0) + energyGain,
      );
      const absorbed = Math.min(taigaShield, dmg);
      this.biel.taigaGuardShield = taigaShield - absorbed;
      dmg -= absorbed;
      if ((this.biel.taigaGuardShield ?? 0) <= 0) {
        this.detonateTaigaGuardianBlessing();
      }
    }

    // Escudo de Pele da Montanha absorve dano e explode se destruído
    const mountainShield = !colActive ? (this.biel.francisMountainShield ?? 0) : 0;
    if (mountainShield > 0) {
      const absorbed = Math.min(mountainShield, dmg);
      this.biel.francisMountainShield = mountainShield - absorbed;
      dmg -= absorbed;
      if ((this.biel.francisMountainShield ?? 0) <= 0) {
        this.biel.francisMountainShield = 0;
        this.biel.francisMountainSkinTimer = 0;
        this.triggerFrancisMountainShatter();
      }
    }

    const curShield = colActive ? 0 : (this.biel.shield ?? 0);
    if (curShield > 0) {
      const absorbed = Math.min(curShield, dmg);
      this.biel.shield = curShield - absorbed;
      dmg -= absorbed;
    }
    this.biel.shieldRegenDelay = 3.5;
    if (dmg > 0) {
      this.biel.hp -= dmg;
      this.biel.hurtFlash = 1.0;
      this.events.push({ type: 'BielHurt' });
    }
  }

  public tick(dtRaw: number, moveX: number, moveZ: number): void {
    const dt = Math.max(0, Math.min(0.05, dtRaw));
    this.events = [];
    const u = this.biel.upgrades;

    if (this.biel.attackCooldown > 0) {
      this.biel.attackCooldown = Math.max(0, this.biel.attackCooldown - dt);
    }
    if (this.biel.castAnimTimer > 0) {
      this.biel.castAnimTimer = Math.max(0, this.biel.castAnimTimer - dt);
    }
    if (this.biel.hurtFlash > 0) {
      const flashDecay = dt * 3 * (1 + u.tenacidade * 0.18);
      this.biel.hurtFlash = Math.max(0, this.biel.hurtFlash - flashDecay);
    }
    if (this.biel.returnCooldown > 0) {
      this.biel.returnCooldown = Math.max(0, this.biel.returnCooldown - dt);
    }
    if (this.biel.bielSkillCooldowns) {
      for (const skillId of BIEL_SKILL_ORDER) {
        const cur = this.biel.bielSkillCooldowns[skillId] ?? 0;
        if (cur > 0) {
          this.biel.bielSkillCooldowns[skillId] = Math.max(0, cur - dt);
        }
      }
    }
    if ((this.biel.dashCooldown ?? 0) > 0) {
      this.biel.dashCooldown = Math.max(0, (this.biel.dashCooldown ?? 0) - dt);
    }
    if ((this.biel.comboResetTimer ?? 0) > 0) {
      this.biel.comboResetTimer = Math.max(
        0,
        (this.biel.comboResetTimer ?? 0) - dt,
      );
      if (this.biel.comboResetTimer === 0) {
        this.biel.comboStep = 0;
      }
    }
    if ((this.biel.invulnTimer ?? 0) > 0) {
      this.biel.invulnTimer = Math.max(0, (this.biel.invulnTimer ?? 0) - dt);
    }
    if ((this.biel.shieldRegenDelay ?? 0) > 0) {
      this.biel.shieldRegenDelay = Math.max(
        0,
        (this.biel.shieldRegenDelay ?? 0) - dt,
      );
    }
    if (this.playerPortalCooldown > 0) {
      this.playerPortalCooldown = Math.max(0, this.playerPortalCooldown - dt);
    }
    this.tickActiveBuffs(dt);

    for (const chest of this.chests) {
      if (chest.cooldown > 0) {
        chest.cooldown = Math.max(0, chest.cooldown - dt);
      }
    }

    if ((this.biel.francisExhaustionTimer ?? 0) > 0) {
      this.biel.francisExhaustionTimer = Math.max(
        0,
        (this.biel.francisExhaustionTimer ?? 0) - dt,
      );
    }
    if ((this.biel.francisMountainSkinTimer ?? 0) > 0) {
      this.biel.francisMountainSkinTimer = Math.max(
        0,
        (this.biel.francisMountainSkinTimer ?? 0) - dt,
      );
      if (
        this.biel.francisMountainSkinTimer === 0 &&
        (this.biel.francisMountainShield ?? 0) > 0
      ) {
        this.biel.francisMountainShield = 0;
        this.triggerFrancisMountainShatter();
      }
    }

    // Temporizadores e mecânicas passivas/ativas de Martins
    if (this.biel.character === 'martins') {
      if ((this.biel.martinsCadenceStacks ?? 0) > 0) {
        this.biel.martinsCadenceTimer = (this.biel.martinsCadenceTimer ?? 0) - dt;
        if ((this.biel.martinsCadenceTimer ?? 0) <= 0) {
          this.biel.martinsCadenceStacks = Math.max(
            0,
            (this.biel.martinsCadenceStacks ?? 0) - 1,
          );
          this.biel.martinsCadenceTimer =
            (this.biel.martinsCadenceStacks ?? 0) > 0
              ? MARTINS_CADENCE_DECAY_INTERVAL
              : 0;
        }
      }
      if ((this.biel.martinsStepReachBuffTimer ?? 0) > 0) {
        this.biel.martinsStepReachBuffTimer = Math.max(
          0,
          (this.biel.martinsStepReachBuffTimer ?? 0) - dt,
        );
      }
      if ((this.biel.martinsGuardTimer ?? 0) > 0) {
        this.biel.martinsGuardTimer = Math.max(
          0,
          (this.biel.martinsGuardTimer ?? 0) - dt,
        );
      }
      if ((this.biel.martinsGuardCounterTimer ?? 0) > 0) {
        this.biel.martinsGuardCounterTimer = Math.max(
          0,
          (this.biel.martinsGuardCounterTimer ?? 0) - dt,
        );
        if (this.biel.martinsGuardCounterTimer === 0) {
          this.biel.martinsGuardBlocked = false;
        }
      }
      if (this.martinsCapoeira) {
        const cap = this.martinsCapoeira;
        cap.timer -= dt;
        if (cap.timer <= 0) {
          const execStep = cap.nextStep;
          cap.bonusGranted = this.executeMartinsCapoeiraStep(
            execStep,
            cap.yaw,
            cap.accelerated,
            cap.hitCounts,
            cap.bonusGranted,
          );
          if (execStep === 2) {
            cap.nextStep = 3;
            cap.timer = cap.accelerated ? 0.14 : 0.28;
            this.biel.martinsCapoeiraStep = 2;
          } else {
            this.martinsCapoeira = null;
            this.biel.martinsCapoeiraStep = 0;
          }
        }
      }
    } else {
      this.martinsCapoeira = null;
      this.martinsRoda = null;
    }

    // Temporizadores e ações em curso de Taiga
    if (this.taigaHitMarks.size > 0) {
      for (const [eid, ttl] of Array.from(this.taigaHitMarks.entries())) {
        const rem = ttl - dt;
        if (rem <= 0) this.taigaHitMarks.delete(eid);
        else this.taigaHitMarks.set(eid, rem);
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
          for (const enemy of this.enemies) {
            if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(fz.inSewer)) continue;
            if (Math.hypot(enemy.x - fz.x, enemy.z - fz.z) <= fz.radius + enemy.radius) {
              const dealt = this.computeHitDamage(enemy, fz.dps * 0.4);
              enemy.hp -= dealt;
              enemy.hitFlash = Math.max(enemy.hitFlash, 0.55);
              this.applyLifesteal(dealt);
              this.recordTaigaEnemyDamage(enemy, 0.02);
            }
          }
        }
        nextFireZones.push(fz);
      }
      this.taigaFireZones = nextFireZones;
    }

    if (this.biel.character === 'taiga') {
      if ((this.biel.taigaQRecastTimer ?? 0) > 0) {
        this.biel.taigaQRecastTimer = Math.max(0, (this.biel.taigaQRecastTimer ?? 0) - dt);
        if (this.biel.taigaQRecastTimer === 0 && !this.biel.taigaTigerForm) {
          if (!this.biel.bielSkillCooldowns) {
            this.biel.bielSkillCooldowns = createInitialBielSkillCooldowns();
          }
          this.biel.bielSkillCooldowns.bolaDeFogo =
            this.getBielSkillMaxCooldowns().bolaDeFogo;
        }
      }
      if ((this.biel.taigaGuardTimer ?? 0) > 0) {
        this.biel.taigaGuardTimer = Math.max(0, (this.biel.taigaGuardTimer ?? 0) - dt);
        if (this.biel.taigaGuardTimer === 0 && (this.biel.taigaGuardShield ?? 0) > 0) {
          this.detonateTaigaGuardianBlessing();
        }
      }
      if ((this.biel.taigaPredatorHasteTimer ?? 0) > 0) {
        this.biel.taigaPredatorHasteTimer = Math.max(
          0,
          (this.biel.taigaPredatorHasteTimer ?? 0) - dt,
        );
      }
      if (this.taigaTigerQPending) {
        this.taigaTigerQPending.timer -= dt;
        if (this.taigaTigerQPending.timer <= 0) {
          const pending = this.taigaTigerQPending;
          this.taigaTigerQPending = null;
          this.executeTaigaTigerQStep(
            2,
            pending.yaw,
            pending.dmg,
            pending.reach,
            pending.firstHitIds,
          );
        }
      }
      if (this.taigaRoarPending) {
        this.taigaRoarPending.timer = Math.max(0, this.taigaRoarPending.timer - dt);
        this.biel.taigaRoarWindupTimer = this.taigaRoarPending.timer;
        if (this.taigaRoarPending.timer <= 0) {
          this.executeTaigaTigerRoarBlast();
        }
      }
    } else {
      this.clearTaigaTransientStates(true);
    }

    const activeCol =
      this.biel.character === 'francis' && this.biel.francisColossus?.active
        ? this.biel.francisColossus
        : null;

    if (activeCol) {
      // Enquanto controla o Colosso, corpo de Francis fica imóvel
      this.biel.velX = 0;
      this.biel.velZ = 0;
      this.biel.dashTimer = 0;
      this.francisTectonicDash = null;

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
        activeCol.skillCooldowns.bolaDeFogo = Math.max(0, activeCol.skillCooldowns.bolaDeFogo - dt);
        activeCol.skillCooldowns.estacaDeGelo = Math.max(0, activeCol.skillCooldowns.estacaDeGelo - dt);
        activeCol.skillCooldowns.laminaDeAgua = Math.max(0, activeCol.skillCooldowns.laminaDeAgua - dt);
      }

      if ((activeCol.dashTimer ?? 0) > 0) {
        activeCol.dashTimer = Math.max(0, (activeCol.dashTimer ?? 0) - dt);
        const rawX = activeCol.x + (activeCol.dashVx ?? 0) * dt;
        const rawZ = activeCol.z + (activeCol.dashVz ?? 0) * dt;
        const [cx, cz] = this.constrainActorPosition(
          activeCol.x,
          activeCol.z,
          rawX,
          rawZ,
          Boolean(activeCol.inSewer),
        );
        activeCol.x = cx;
        activeCol.z = cz;
        const dashSpeed = Math.max(1, Math.hypot(activeCol.dashVx ?? 0, activeCol.dashVz ?? 0));
        const dnx = (activeCol.dashVx ?? 0) / dashSpeed;
        const dnz = (activeCol.dashVz ?? 0) / dashSpeed;
        for (const enemy of this.enemies) {
          if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(activeCol.inSewer)) continue;
          if (this.francisColossusDashHitIds.includes(enemy.id)) continue;
          if (Math.hypot(enemy.x - activeCol.x, enemy.z - activeCol.z) <= enemy.radius + 1.45) {
            this.francisColossusDashHitIds.push(enemy.id);
            const dealt = this.computeHitDamage(
              enemy,
              (this.getEffectiveBaseDamage() + activeCol.maxHp * 0.04) * 0.9,
            );
            enemy.hp -= dealt;
            enemy.hitFlash = 1.0;
            if (!(this.devTestMode && this.devEnemiesPassive) && !enemy.isBoss) {
              const sideX = -dnz;
              const sideZ = dnx;
              const sign =
                (enemy.x - activeCol.x) * sideX + (enemy.z - activeCol.z) * sideZ >= 0 ? 1 : -1;
              enemy.x += (sideX * sign * 1.4 + dnx * 0.8);
              enemy.z += (sideZ * sign * 1.4 + dnz * 0.8);
            }
          }
        }
        if (activeCol.dashTimer === 0) {
          this.triggerColossusQuake(
            activeCol.x,
            activeCol.z,
            4.2,
            (this.getEffectiveBaseDamage() * 1.2 + activeCol.maxHp * 0.05),
            Boolean(activeCol.inSewer),
          );
          this.francisColossusDashHitIds = [];
        }
      } else {
        const moveLen = Math.hypot(moveX, moveZ);
        if (moveLen > 0.001) {
          const spd = this.getColossusEffectiveSpeed();
          const nx = moveX / moveLen;
          const nz = moveZ / moveLen;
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

      if (this.devTestMode && this.devInvincible && activeCol.active) {
        activeCol.hp = activeCol.maxHp;
      }
      if (activeCol.timer <= 0) {
        this.recallFrancisColossus(false);
      }
    } else if (this.taigaFlameDash && this.biel.character === 'taiga') {
      const dash = this.taigaFlameDash;
      const fromX = this.biel.x;
      const fromZ = this.biel.z;
      dash.timer = Math.max(0, dash.timer - dt);
      const [cx, cz] = this.constrainPosition(
        this.biel.x + dash.vx * dt,
        this.biel.z + dash.vz * dt,
      );
      this.biel.x = cx;
      this.biel.z = cz;
      this.biel.velX = 0;
      this.biel.velZ = 0;

      const durMult = 1 + u.duracao * 0.12;
      const areaMult = 1 + u.areaDeEfeito * 0.12;
      dash.trailTimer -= dt;
      if (dash.trailTimer <= 0) {
        dash.trailTimer = 0.07;
        this.taigaFireZones.push({
          id: this.allocId(),
          ownerId: 'local',
          x: cx,
          z: cz,
          radius: 1.85 * areaMult,
          remaining: 3.2 * durMult,
          tickTimer: 0.12,
          dps: 14 + this.getEffectiveBaseDamage() * 0.45 + u.danoContinuo * 4.0,
          inSewer: this.biel.inSewer,
        });
      }

      for (const enemy of this.enemies) {
        if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(this.biel.inSewer)) continue;
        if (dash.hitIds.includes(enemy.id)) continue;
        if (Math.hypot(enemy.x - cx, enemy.z - cz) <= enemy.radius + 1.35) {
          dash.hitIds.push(enemy.id);
          dash.anyHit = true;
          const dealt = this.computeHitDamage(enemy, dash.dmg);
          enemy.hp -= dealt;
          enemy.hitFlash = 1.0;
          enemy.dotTimer = Math.max(enemy.dotTimer ?? 0, 3.0 * durMult);
          enemy.dotDps = Math.max(enemy.dotDps ?? 0, 10 + this.getEffectiveBaseDamage() * 0.25);
          this.applyLifesteal(dealt);
          this.recordTaigaEnemyDamage(
            enemy,
            TAIGA_ESSENCE_MELEE + (enemy.isBoss ? TAIGA_ESSENCE_BOSS_BONUS : 0),
          );
          this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
        }
      }

      if (dash.timer <= 0) {
        if (dash.anyHit && this.biel.bielSkillCooldowns) {
          this.biel.bielSkillCooldowns.laminaDeAgua = Number(
            (this.biel.bielSkillCooldowns.laminaDeAgua * 0.65).toFixed(1),
          );
        }
        this.events.push({
          type: 'TaigaFlameDash',
          fromX,
          fromZ,
          toX: cx,
          toZ: cz,
          yaw: dash.yaw,
          cdReduced: dash.anyHit,
          inSewer: this.biel.inSewer,
        });
        this.taigaFlameDash = null;
      }
    } else if (this.taigaLeap && this.biel.character === 'taiga') {
      const leap = this.taigaLeap;
      leap.timer = Math.max(0, leap.timer - dt);
      const t = 1 - leap.timer / Math.max(0.01, leap.duration);
      this.biel.x = leap.fromX + (leap.toX - leap.fromX) * t;
      this.biel.z = leap.fromZ + (leap.toZ - leap.fromZ) * t;
      this.biel.yaw = leap.yaw;
      this.biel.velX = 0;
      this.biel.velZ = 0;
      if (leap.timer <= 0) {
        this.finishTaigaHunterLeap();
      }
    } else if (this.taigaPredatorExec && this.biel.character === 'taiga') {
      const exec = this.taigaPredatorExec;
      const target = this.enemies.find((e) => e.id === exec.targetId);
      if (!target || target.hp <= 0 || Boolean(target.inSewer) !== Boolean(this.biel.inSewer)) {
        if (exec.phase !== 'pursuit') {
          this.triggerTaigaPredatorKillReward(exec.durMult);
        }
        this.taigaPredatorExec = null;
        this.biel.taigaPredatorExecActive = false;
      } else {
        this.biel.invulnTimer = Math.max(this.biel.invulnTimer ?? 0, 0.12);
        const dx = target.x - this.biel.x;
        const dz = target.z - this.biel.z;
        const dist = Math.hypot(dx, dz);
        const nx = dist > 0.01 ? dx / dist : Math.sin(exec.yaw);
        const nz = dist > 0.01 ? dz / dist : Math.cos(exec.yaw);
        exec.yaw = Math.atan2(nx, nz);
        this.biel.yaw = exec.yaw;
        this.biel.velX = 0;
        this.biel.velZ = 0;

        if (exec.phase === 'pursuit') {
          exec.timer -= dt;
          const stepDist = Math.min(dist, 28.0 * dt);
          const [cx, cz] = this.constrainPosition(
            this.biel.x + nx * stepDist,
            this.biel.z + nz * stepDist,
          );
          this.biel.x = cx;
          this.biel.z = cz;
          const newDist = Math.hypot(target.x - cx, target.z - cz);
          if (newDist <= target.radius + 1.45 || exec.timer <= 0) {
            const dealt = this.computeHitDamage(target, exec.dmg * 0.78);
            target.hp -= dealt;
            target.hitFlash = 1.0;
            this.applyLifesteal(dealt);
            this.recordTaigaEnemyDamage(target, 0);
            const killed = target.hp <= 0;
            if (killed) {
              this.triggerTaigaPredatorKillReward(exec.durMult);
            }
            this.events.push({ type: 'EnemyHit', x: target.x, z: target.z, inSewer: target.inSewer });
            this.events.push({
              type: 'TaigaPredatorStep',
              kind: 'impact',
              x: target.x,
              z: target.z,
              yaw: exec.yaw,
              radius: 2.2,
              killed,
              inSewer: target.inSewer,
            });
            if (killed) {
              this.taigaPredatorExec = null;
              this.biel.taigaPredatorExecActive = false;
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
          );
          this.biel.x = cx;
          this.biel.z = cz;
          exec.slashTimer -= dt;
          if (exec.slashTimer <= 0) {
            exec.slashesLeft -= 1;
            exec.slashTimer = 0.13;
            const dealt = this.computeHitDamage(target, exec.dmg * 0.56);
            target.hp -= dealt;
            target.hitFlash = 1.0;
            this.applyLifesteal(dealt);
            this.recordTaigaEnemyDamage(target, 0);
            const killed = target.hp <= 0;
            if (killed) {
              this.triggerTaigaPredatorKillReward(exec.durMult);
            }
            this.events.push({ type: 'EnemyHit', x: target.x, z: target.z, inSewer: target.inSewer });
            this.events.push({
              type: 'TaigaPredatorStep',
              kind: 'claw',
              x: target.x,
              z: target.z,
              yaw: exec.yaw,
              radius: 2.4,
              killed,
              inSewer: target.inSewer,
            });
            if (killed) {
              this.taigaPredatorExec = null;
              this.biel.taigaPredatorExecActive = false;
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
          );
          this.biel.x = cx;
          this.biel.z = cz;
          exec.timer -= dt;
          if (exec.timer <= 0) {
            const missingRatio = Math.max(
              0,
              Math.min(1, 1 - target.hp / Math.max(1, target.maxHp)),
            );
            const biteRaw = exec.dmg * 1.48 * (1 + missingRatio * 0.9);
            const dealt = this.computeHitDamage(target, biteRaw);
            target.hp -= dealt;
            target.hitFlash = 1.0;
            this.applyLifesteal(dealt);
            this.recordTaigaEnemyDamage(target, 0);
            const killed = target.hp <= 0;
            if (killed) {
              this.triggerTaigaPredatorKillReward(exec.durMult);
            }
            this.events.push({ type: 'EnemyHit', x: target.x, z: target.z, inSewer: target.inSewer });
            this.events.push({
              type: 'TaigaPredatorStep',
              kind: 'bite',
              x: target.x,
              z: target.z,
              yaw: exec.yaw,
              radius: 2.8,
              killed,
              inSewer: target.inSewer,
            });
            this.taigaPredatorExec = null;
            this.biel.taigaPredatorExecActive = false;
          }
        }
      }
    } else if (this.francisTectonicDash) {
      const dash = this.francisTectonicDash;
      dash.timer = Math.max(0, dash.timer - dt);
      const rawNextX = this.biel.x + dash.vx * dt;
      const rawNextZ = this.biel.z + dash.vz * dt;
      const [cx, cz] = this.constrainPosition(rawNextX, rawNextZ);
      const hitWall = Math.hypot(cx - rawNextX, cz - rawNextZ) > 0.08;
      this.biel.x = cx;
      this.biel.z = cz;
      this.biel.velX = 0;
      this.biel.velZ = 0;

      const dashSpd = Math.max(1, Math.hypot(dash.vx, dash.vz));
      const dnx = dash.vx / dashSpd;
      const dnz = dash.vz / dashSpd;
      let stoppedByBoss = false;

      for (const enemy of this.enemies) {
        if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(this.biel.inSewer)) continue;
        if (Math.hypot(enemy.x - cx, enemy.z - cz) <= enemy.radius + 1.15) {
          if (enemy.isBoss) {
            const dealt = this.computeHitDamage(enemy, dash.dmg * 1.55);
            enemy.hp -= dealt;
            enemy.hitFlash = 1.0;
            this.applyLifesteal(dealt);
            this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
            this.events.push({
              type: 'FrancisTectonicCrash',
              x: cx,
              z: cz,
              radius: 3.4,
              wallHit: false,
              inSewer: this.biel.inSewer,
            });
            stoppedByBoss = true;
            break;
          }
          if (!dash.hitIds.includes(enemy.id)) {
            dash.hitIds.push(enemy.id);
            const dealt = this.computeHitDamage(enemy, dash.dmg * 0.78);
            enemy.hp -= dealt;
            enemy.hitFlash = 1.0;
            this.applyLifesteal(dealt);
            if (!(this.devTestMode && this.devEnemiesPassive)) {
              const sideX = -dnz;
              const sideZ = dnx;
              const sign = (enemy.x - cx) * sideX + (enemy.z - cz) * sideZ >= 0 ? 1 : -1;
              enemy.x += sideX * sign * 1.5 + dnx * 0.9;
              enemy.z += sideZ * sign * 1.5 + dnz * 0.9;
            }
            this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z, inSewer: enemy.inSewer });
          }
        }
      }

      if (hitWall) {
        const boomRadius = 4.2 * (1 + u.areaDeEfeito * 0.12) * 1.15;
        for (const enemy of this.enemies) {
          if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(this.biel.inSewer)) continue;
          if (Math.hypot(enemy.x - cx, enemy.z - cz) <= boomRadius + enemy.radius) {
            const dealt = this.computeHitDamage(enemy, dash.dmg * 1.25);
            enemy.hp -= dealt;
            enemy.hitFlash = 1.0;
            this.applyLifesteal(dealt);
          }
        }
        this.events.push({
          type: 'FrancisTectonicCrash',
          x: cx,
          z: cz,
          radius: boomRadius,
          wallHit: true,
          inSewer: this.biel.inSewer,
        });
        this.francisTectonicDash = null;
      } else if (stoppedByBoss || dash.timer <= 0) {
        this.francisTectonicDash = null;
      }
    } else if (this.martinsRoda && this.biel.character === 'martins') {
      const roda = this.martinsRoda;
      roda.timer = Math.max(0, roda.timer - dt);
      this.biel.martinsUltTimer = roda.timer;
      if ((this.biel.martinsCadenceStacks ?? 0) > 0) {
        this.biel.martinsCadenceTimer = Math.max(
          this.biel.martinsCadenceTimer ?? 0,
          1.2,
        );
      }
      const steerSpeed = this.getEffectiveSpeed();
      const [cx, cz] = this.constrainPosition(
        this.biel.x + roda.targetDx * steerSpeed * dt,
        this.biel.z + roda.targetDz * steerSpeed * dt,
      );
      this.biel.x = cx;
      this.biel.z = cz;
      this.biel.yaw = roda.yaw;
      this.biel.velX = roda.targetDx * steerSpeed;
      this.biel.velZ = roda.targetDz * steerSpeed;

      roda.stepTimer -= dt;
      if (roda.timer <= 0) {
        this.executeMartinsRodaStep(roda.stepIndex, true);
        this.martinsRoda = null;
        this.biel.martinsUltTimer = 0;
        this.biel.martinsUltEmpowered = false;
      } else if (roda.stepTimer <= 0) {
        this.executeMartinsRodaStep(roda.stepIndex, false);
        roda.stepIndex += 1;
        roda.stepTimer = MARTINS_RODA_STEP_INTERVAL;
      }
    } else if ((this.biel.dashTimer ?? 0) > 0) {
      this.biel.dashTimer = Math.max(0, (this.biel.dashTimer ?? 0) - dt);
      const nextX = this.biel.x + (this.biel.dashVx ?? 0) * dt;
      const nextZ = this.biel.z + (this.biel.dashVz ?? 0) * dt;
      const [cx, cz] = this.constrainPosition(nextX, nextZ);
      this.biel.x = cx;
      this.biel.z = cz;
      this.biel.velX = 0;
      this.biel.velZ = 0;
    } else {
      const moveLen = Math.hypot(moveX, moveZ);
      const maxSpeed = this.getEffectiveSpeed();
      const targetVx = moveLen > 0.001 ? (moveX / moveLen) * maxSpeed : 0;
      const targetVz = moveLen > 0.001 ? (moveZ / moveLen) * maxSpeed : 0;
      const accelRate = 24 + u.aceleracao * 8;
      const blend = Math.min(1, accelRate * dt);
      const velX = (this.biel.velX ?? 0) + (targetVx - (this.biel.velX ?? 0)) * blend;
      const velZ = (this.biel.velZ ?? 0) + (targetVz - (this.biel.velZ ?? 0)) * blend;
      this.biel.velX = velX;
      this.biel.velZ = velZ;

      if (Math.hypot(velX, velZ) > 0.01) {
        const nextX = this.biel.x + velX * dt;
        const nextZ = this.biel.z + velZ * dt;
        const [cx, cz] = this.constrainPosition(nextX, nextZ);
        this.biel.x = cx;
        this.biel.z = cz;
        if (moveLen > 0.001 && this.biel.castAnimTimer <= 0) {
          this.biel.yaw = Math.atan2(moveX / moveLen, moveZ / moveLen);
        }
      }
    }

    const distAltar = this.biel.inSewer
      ? Infinity
      : Math.hypot(this.biel.x - ALTAR_POS.x, this.biel.z - ALTAR_POS.z);
    const distCityAltar = this.biel.inSewer
      ? Infinity
      : Math.hypot(this.biel.x - CITY_ALTAR_POS.x, this.biel.z - CITY_ALTAR_POS.z);
    const atMainAltar = distAltar <= ALTAR_RADIUS;
    const atCityAltar = distCityAltar <= CITY_ALTAR_RADIUS;
    const maxShield = u.escudo * 18;
    this.biel.maxShield = maxShield;

    if (atMainAltar || atCityAltar) {
      this.biel.hp = Math.min(this.biel.maxHp, this.biel.hp + 28 * dt);
      if (maxShield > 0) {
        this.biel.shield = Math.min(maxShield, (this.biel.shield ?? 0) + 25 * dt);
      }
      if (u.ressurgimento > 0) {
        this.biel.reviveReady = true;
      }
      if (this.biel.carriedDrops.length > 0) {
        const count = this.biel.carriedDrops.length;
        const baseGold = this.biel.carriedDrops.reduce(
          (sum, d) => sum + DROP_META[d].gold,
          0,
        );
        const goldEarned = Math.round(baseGold * this.getGoldMultiplier());
        this.biel.carriedDrops = [];
        this.biel.gold += goldEarned;
        this.totalGoldEarned += goldEarned;
        this.events.push({
          type: 'DropsSold',
          count,
          goldEarned,
          atCity: atCityAltar,
        });
      }
    } else {
      const buffRegen = this.hasBuff('padaria') ? 1.5 : 0;
      const passiveRegen =
        0.6 + u.vitalidade * 0.35 + u.regeneracao * 1.2 + buffRegen;
      this.biel.hp = Math.min(this.biel.maxHp, this.biel.hp + passiveRegen * dt);
      if (maxShield > 0 && (this.biel.shieldRegenDelay ?? 0) <= 0) {
        this.biel.shield = Math.min(
          maxShield,
          (this.biel.shield ?? 0) + (2.5 + u.escudo * 1.8) * dt,
        );
      }
    }

    const cdrScale = this.getEffectiveCdrScale();

    // Habilidade passiva: Aura ao redor do personagem
    if (u.aura > 0) {
      this.biel.auraTimer = (this.biel.auraTimer ?? 0) - dt;
      if (this.biel.auraTimer <= 0) {
        this.biel.auraTimer = Math.max(0.42, 1.0 * cdrScale);
        const auraRadius =
          (2.8 + u.aura * 0.65) * (1 + u.areaDeEfeito * 0.08);
        const auraBaseDmg = (6 + u.aura * 4.5) * (1 + u.duracao * 0.08);
        for (const enemy of this.enemies) {
          if (Boolean(enemy.inSewer) !== Boolean(this.biel.inSewer)) continue;
          const d = Math.hypot(enemy.x - this.biel.x, enemy.z - this.biel.z);
          if (d <= auraRadius + enemy.radius) {
            const dealt = this.computeHitDamage(enemy, auraBaseDmg);
            enemy.hp -= dealt;
            enemy.hitFlash = Math.max(enemy.hitFlash, 0.7);
            this.applyLifesteal(dealt);
            this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z });
          }
        }
      }
    }

    // Habilidade passiva: Invocação de aliado arcano
    if (u.invocacao > 0 && this.enemies.length > 0) {
      this.biel.summonTimer = (this.biel.summonTimer ?? 0) - dt;
      if (this.biel.summonTimer <= 0) {
        this.biel.summonTimer = Math.max(0.65, 2.2 * cdrScale);
        const maxRange = 13.5 * (1 + u.alcance * 0.08);
        let nearest: EnemyState | null = null;
        let bestD = maxRange;
        for (const enemy of this.enemies) {
          if (Boolean(enemy.inSewer) !== Boolean(this.biel.inSewer)) continue;
          const d = Math.hypot(enemy.x - this.biel.x, enemy.z - this.biel.z);
          if (d < bestD) {
            bestD = d;
            nearest = enemy;
          }
        }
        if (nearest) {
          const dx = nearest.x - this.biel.x;
          const dz = nearest.z - this.biel.z;
          const d = Math.max(0.01, Math.hypot(dx, dz));
          const sx = dx / d;
          const sz = dz / d;
          const allyDmg =
            (10 + this.getEffectiveBaseDamage() * 0.45) * (1 + u.invocacao * 0.2);
          const orbSpd = 19.0 * this.getOrbSpeedMultiplier();
          this.orbs.push({
            id: this.allocId(),
            kind: 'dream',
            x: this.biel.x + sx * 0.8,
            y: 1.45,
            z: this.biel.z + sz * 0.8,
            vx: sx * orbSpd,
            vz: sz * orbSpd,
            damage: allyDmg,
            ttl: 1.35 * (1 + u.duracao * 0.12),
            pierceLeft: Math.floor(u.perfuracao / 2),
            ricochetLeft: u.ricochete,
            hitIds: [],
            extraRadius: 0.52 * (1 + u.areaDeEfeito * 0.12),
            inSewer: this.biel.inSewer,
          });
        }
      }
    }

    const nextOrbs: ArcaneOrb[] = [];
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
              this.events.push({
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
          pointHitsStaticObstacle(orb.x, orb.z, orb.extraRadius ?? 0.5, {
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
        const extraR = orb.extraRadius ?? 0.52;
        for (const enemy of this.enemies) {
          if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(orb.inSewer)) continue;
          if (!enemy.isBoss) continue;
          const dx = enemy.x - orb.x;
          const dz = enemy.z - orb.z;
          const hitR = enemy.radius + extraR;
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
      const extraR =
        orb.extraRadius ??
        (orb.kind === 'dream' ? 0.62 : 0.48) * (1 + u.areaDeEfeito * 0.12);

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
            orb.x,
            orb.z,
            orb.explosionRadius ?? 3.6,
            orb.damage * 1.15,
            undefined,
            Boolean(orb.inSewer),
            orb.lifestealFlat ?? 0,
          );
        } else {
          this.events.push({
            type: 'OrbBlocked',
            x: orb.x,
            z: orb.z,
            kind: orb.kind,
            inSewer: orb.inSewer,
            byBielInk: orb.visualVariant === 'biel_ink' ? true : undefined,
          });
        }
        continue;
      }

      if (orb.ttl <= 0) {
        if (orb.kind === 'fireball') {
          this.detonateFireball(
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

      const hitIds = orb.hitIds ?? [];
      let hitEnemy: EnemyState | null = null;
      for (const enemy of this.enemies) {
        if (Boolean(enemy.inSewer) !== Boolean(orb.inSewer)) continue;
        if (hitIds.includes(enemy.id)) continue;
        const dx = enemy.x - orb.x;
        const dz = enemy.z - orb.z;
        const hitR = enemy.radius + extraR;
        if (dx * dx + dz * dz <= hitR * hitR) {
          hitEnemy = enemy;
          break;
        }
      }

      if (hitEnemy) {
        const dealt = this.computeHitDamage(hitEnemy, orb.damage);
        hitEnemy.hp -= dealt;
        hitEnemy.hitFlash = 1.0;
        this.applyLifesteal(dealt);
        if ((orb.lifestealFlat ?? 0) > 0) {
          this.biel.hp = Math.min(
            this.biel.maxHp,
            this.biel.hp + (orb.lifestealFlat ?? 0),
          );
        }
        this.applyEnemyDot(hitEnemy);
        if (this.biel.character === 'taiga' && orb.kind === 'melee_wave') {
          this.recordTaigaEnemyDamage(
            hitEnemy,
            TAIGA_ESSENCE_RANGED + (hitEnemy.isBoss ? TAIGA_ESSENCE_BOSS_BONUS : 0),
          );
        }
        if (orb.slowDuration && orb.slowDuration > 0) {
          hitEnemy.slowTimer = Math.max(hitEnemy.slowTimer ?? 0, orb.slowDuration);
        }
        if (!(this.devTestMode && this.devEnemiesPassive)) {
          const spd = Math.max(0.01, Math.hypot(orb.vx, orb.vz));
          const baseKb = orb.knockbackDist ?? 0.45;
          const kb = hitEnemy.isBoss ? Math.min(0.55, baseKb * 0.3) : baseKb;
          hitEnemy.x += (orb.vx / spd) * kb;
          hitEnemy.z += (orb.vz / spd) * kb;
        }
        this.events.push({
          type: 'EnemyHit',
          x: hitEnemy.x,
          z: hitEnemy.z,
          inSewer: hitEnemy.inSewer,
          byBielInk: orb.visualVariant === 'biel_ink' ? true : undefined,
        });
        hitIds.push(hitEnemy.id);
        orb.hitIds = hitIds;

        if (orb.kind === 'fireball') {
          this.detonateFireball(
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

        if ((orb.pierceLeft ?? 0) > 0) {
          orb.pierceLeft = (orb.pierceLeft ?? 0) - 1;
          nextOrbs.push(orb);
        } else if ((orb.ricochetLeft ?? 0) > 0) {
          orb.ricochetLeft = (orb.ricochetLeft ?? 0) - 1;
          let bounceTarget: EnemyState | null = null;
          let bestDist = 9.5;
          for (const candidate of this.enemies) {
            if (Boolean(candidate.inSewer) !== Boolean(orb.inSewer)) continue;
            if (candidate.hp <= 0 || hitIds.includes(candidate.id)) continue;
            const d = Math.hypot(candidate.x - orb.x, candidate.z - orb.z);
            if (d < bestDist) {
              bestDist = d;
              bounceTarget = candidate;
            }
          }
          if (bounceTarget) {
            const spd = Math.max(12, Math.hypot(orb.vx, orb.vz));
            const bdx = bounceTarget.x - orb.x;
            const bdz = bounceTarget.z - orb.z;
            const bdist = Math.max(0.01, Math.hypot(bdx, bdz));
            orb.vx = (bdx / bdist) * spd;
            orb.vz = (bdz / bdist) * spd;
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
          if (
            this.playerPortalCooldown <= 0 &&
            Boolean(portal.inSewer) === Boolean(this.biel.inSewer)
          ) {
            const dA = Math.hypot(this.biel.x - portal.ax, this.biel.z - portal.az);
            const dB = Math.hypot(this.biel.x - portal.bx, this.biel.z - portal.bz);
            if (dA <= 1.15 || dB <= 1.15) {
              const fromX = dA <= dB ? portal.ax : portal.bx;
              const fromZ = dA <= dB ? portal.az : portal.bz;
              const toX = dA <= dB ? portal.bx : portal.ax;
              const toZ = dA <= dB ? portal.bz : portal.az;
              const [cx, cz] = this.constrainPosition(
                toX + Math.sin(this.biel.yaw) * 0.4,
                toZ + Math.cos(this.biel.yaw) * 0.4,
              );
              this.biel.x = cx;
              this.biel.z = cz;
              this.playerPortalCooldown = 1.35;
              this.events.push({
                type: 'BielPortalUsed',
                fromX,
                fromZ,
                toX: cx,
                toZ: cz,
                inSewer: this.biel.inSewer,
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
              enemy.portalCooldown = 1.85;
              enemy.slowTimer = Math.max(enemy.slowTimer ?? 0, 1.8 * (1 + u.duracao * 0.12));
              if (!(this.devTestMode && this.devEnemiesPassive)) {
                enemy.x = toX;
                enemy.z = toZ;
              }
              this.applyBielAnnotationAndCorrelation(
                enemy,
                'coordenada',
                this.getEffectiveBaseDamage() * 0.65,
                { x: fromX, z: fromZ },
              );
              this.events.push({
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
          this.detonateAxiomAt(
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

    // Chuva de Pedras: ondas periódicas de impacto na área alvo
    if (this.stoneRainZones.length > 0) {
      const nextZones: typeof this.stoneRainZones = [];
      for (const zone of this.stoneRainZones) {
        zone.waveTimer -= dt;
        if (zone.waveTimer <= 0) {
          zone.wavesLeft -= 1;
          zone.waveTimer = zone.waveInterval;
          this.events.push({
            type: 'RockImpact',
            x: zone.x,
            z: zone.z,
            radius: zone.radius,
            inSewer: zone.inSewer,
          });
          for (const enemy of this.enemies) {
            if (Boolean(enemy.inSewer) !== Boolean(zone.inSewer)) continue;
            if (enemy.hp <= 0) continue;
            const dx = enemy.x - zone.x;
            const dz = enemy.z - zone.z;
            const d = Math.hypot(dx, dz);
            if (d <= zone.radius + enemy.radius) {
              const dealt = this.computeHitDamage(enemy, zone.damagePerWave);
              enemy.hp -= dealt;
              enemy.hitFlash = 1.0;
              this.applyLifesteal(dealt);
              if ((zone.lifestealFlat ?? 0) > 0) {
                this.biel.hp = Math.min(
                  this.biel.maxHp,
                  this.biel.hp + (zone.lifestealFlat ?? 0),
                );
              }
              if (!(this.devTestMode && this.devEnemiesPassive) && !enemy.isBoss && d > 0.05) {
                enemy.x += (dx / d) * 0.45;
                enemy.z += (dz / d) * 0.45;
              }
              this.events.push({ type: 'EnemyHit', x: enemy.x, z: enemy.z });
            }
          }
        }
        if (zone.wavesLeft > 0) {
          nextZones.push(zone);
        }
      }
      this.stoneRainZones = nextZones;
    }

    // Aplica Dano Contínuo (fogo/veneno)
    for (const enemy of this.enemies) {
      if ((enemy.dotTimer ?? 0) > 0 && enemy.hp > 0) {
        enemy.dotTimer = Math.max(0, (enemy.dotTimer ?? 0) - dt);
        enemy.hp -= (enemy.dotDps ?? 0) * dt;
      }
    }

    // Explosões em cadeia ao derrotar inimigos (atributo Explosão)
    const explosions: Array<{ x: number; z: number; radius: number; dmg: number; inSewer?: boolean }> = [];
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 && u.explosao > 0) {
        const expChance = Math.min(0.9, u.explosao * 0.12);
        if (this.nextRand() < expChance) {
          explosions.push({
            x: enemy.x,
            z: enemy.z,
            radius: 3.6 * (1 + u.areaDeEfeito * 0.08),
            dmg: 25 + this.getEffectiveBaseDamage() * (0.75 + u.explosao * 0.25),
            inSewer: enemy.inSewer,
          });
        }
      }
    }
    for (const exp of explosions) {
      for (const target of this.enemies) {
        if (Boolean(target.inSewer) !== Boolean(exp.inSewer)) continue;
        if (target.hp <= 0) continue;
        const d = Math.hypot(target.x - exp.x, target.z - exp.z);
        if (d <= exp.radius + target.radius) {
          target.hp -= exp.dmg;
          target.hitFlash = 1.0;
          this.events.push({ type: 'EnemyHit', x: target.x, z: target.z });
        }
      }
    }

    const aliveEnemies: EnemyState[] = [];
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0) {
        this.totalKills += 1;
        if (this.biel.character === 'taiga') {
          if (this.taigaHitMarks.has(enemy.id) && !this.biel.taigaTigerForm) {
            this.grantTaigaEssence(
              TAIGA_ESSENCE_KILL + (enemy.isBoss ? TAIGA_ESSENCE_BOSS_BONUS : 0),
            );
          }
          const leapMark = this.taigaLeapMarks.get(enemy.id);
          if (
            leapMark &&
            this.biel.taigaTigerForm &&
            !this.taigaRefundedLeapCastIds.has(leapMark.castId)
          ) {
            this.taigaRefundedLeapCastIds.add(leapMark.castId);
            if (this.biel.bielSkillCooldowns) {
              this.biel.bielSkillCooldowns.laminaDeAgua = Number(
                (this.biel.bielSkillCooldowns.laminaDeAgua * 0.3).toFixed(1),
              );
            }
            this.events.push({
              type: 'TaigaLeapReset',
              x: enemy.x,
              z: enemy.z,
              inSewer: enemy.inSewer,
            });
          }
        }
        this.taigaHitMarks.delete(enemy.id);
        this.taigaLeapMarks.delete(enemy.id);
        if (u.ganancia > 0 || u.experiencia > 0) {
          const bounty = Math.round(
            (u.ganancia * 1.5 + u.experiencia * 0.8) * enemy.zone,
          );
          if (bounty > 0) {
            this.biel.gold += bounty;
            this.totalGoldEarned += bounty;
          }
        }
        const zoneNpcId = getNpcIdForZone(enemy.zone);
        if (zoneNpcId) {
          const zoneQuest = this.quests[zoneNpcId];
          const zoneDef = NPC_DEFINITIONS[zoneNpcId];
          if (zoneQuest.status === 'active') {
            zoneQuest.progress = Math.min(
              zoneDef.targetKills,
              zoneQuest.progress + 1,
            );
            if (zoneQuest.progress >= zoneDef.targetKills) {
              zoneQuest.status = 'ready';
            }
          } else if (
            zoneQuest.status === 'completed' &&
            zoneQuest.extraStatus === 'active'
          ) {
            zoneQuest.extraProgress = Math.min(
              zoneDef.extraTargetKills,
              (zoneQuest.extraProgress ?? 0) + 1,
            );
            if (zoneQuest.extraProgress >= zoneDef.extraTargetKills) {
              zoneQuest.extraStatus = 'ready';
            }
          }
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
          const bossLootCount = 3;
          for (let i = 0; i < bossLootCount; i++) {
            const ang = (i / bossLootCount) * Math.PI * 2;
            this.drops.push({
              id: this.allocId(),
              kind: enemy.zone >= 6 ? 'NucleoArcano' : 'CristalEtereo',
              x: enemy.x + Math.cos(ang) * 1.15,
              z: enemy.z + Math.sin(ang) * 1.15,
              age: 0,
              inSewer: enemy.inSewer,
            });
          }
          const bossGold = Math.round(
            (45 + enemy.zone * 12) * this.getGoldMultiplier(),
          );
          this.biel.gold += bossGold;
          this.totalGoldEarned += bossGold;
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
          const luckBonus = (this.hasBuff('fonte') ? 0.15 : 0) + nightRareBonus;
          if (
            (u.sorte > 0 || luckBonus > 0) &&
            this.nextRand() < Math.min(0.88, u.sorte * 0.1 + luckBonus)
          ) {
            dropKind = this.upgradeDropTier(dropKind);
          }
          if (enemy.isNocturnal) {
            dropKind = this.upgradeDropTier(dropKind);
            const nocturnalGold = Math.round(
              (18 + enemy.zone * 12) * this.getGoldMultiplier(),
            );
            this.biel.gold += nocturnalGold;
            this.totalGoldEarned += nocturnalGold;
          } else if (this.isNight && !enemy.inSewer) {
            const nightGold = Math.round((4 + enemy.zone * 3) * this.getGoldMultiplier());
            this.biel.gold += nightGold;
            this.totalGoldEarned += nightGold;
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
            u.descoberta > 0 &&
            this.nextRand() < Math.min(0.6, u.descoberta * 0.08)
          ) {
            const bonusKind = this.upgradeDropTier(dropKind);
            this.drops.push({
              id: this.allocId(),
              kind: bonusKind,
              x: enemy.x + 0.65,
              z: enemy.z - 0.55,
              age: 0,
              inSewer: enemy.inSewer,
            });
            const chestGold = Math.round(
              (8 + enemy.zone * 10) * this.getGoldMultiplier(),
            );
            this.biel.gold += chestGold;
            this.totalGoldEarned += chestGold;
          }
        }
        if (enemy.isBoss && this.isEndgameUnlocked()) {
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
            (75 + enemy.zone * 25 + tier * 40) * this.getGoldMultiplier(),
          );
          this.biel.gold += endgameGold;
          this.totalGoldEarned += endgameGold;
          this.endgameBossTier = Math.min(10, Math.max(1, tier + 1));
          this.events.push({
            type: 'EndgameBossDefeated',
            name: getBossHudTitle(enemy),
            ascensionTier: tier,
            goldEarned: endgameGold,
            x: enemy.x,
            z: enemy.z,
            inSewer: enemy.inSewer,
          });
        }
        if (this.devTestMode) {
          this.devRespawnQueue.push({
            kind: enemy.kind,
            zone: enemy.zone,
            homeX: enemy.homeX,
            homeZ: enemy.homeZ,
            timer: 2.0,
          });
        }
        this.events.push({
          type: 'EnemyDefeated',
          x: enemy.x,
          z: enemy.z,
          kind: enemy.kind,
          isBoss: enemy.isBoss,
          zone: enemy.zone,
          inSewer: enemy.inSewer,
          customName: enemy.customName,
        });
      } else {
        aliveEnemies.push(enemy);
      }
    }
    this.enemies = aliveEnemies;

    // Projéteis inimigos (Espectros, Sentinelas e Chefes)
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
        const liveCol =
          this.biel.character === 'francis' && this.biel.francisColossus?.active
            ? this.biel.francisColossus
            : null;
        if (
          liveCol &&
          Boolean(proj.inSewer) === Boolean(liveCol.inSewer) &&
          Math.hypot(proj.x - liveCol.x, proj.z - liveCol.z) <= proj.radius + 0.9
        ) {
          this.applyDamageToColossus(
            proj.damage,
            proj.kind.startsWith('boss_') || proj.kind === 'runic',
          );
          continue;
        }
        if (
          Boolean(proj.inSewer) === Boolean(this.biel.inSewer) &&
          Math.hypot(proj.x - this.biel.x, proj.z - this.biel.z) <=
            proj.radius + 0.45
        ) {
          this.applyDamageToBiel(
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

    // Ataques telegrafados no chão e investidas
    if (this.enemyTelegraphs.length > 0) {
      const nextTelegraphs: EnemyTelegraph[] = [];
      for (const tel of this.enemyTelegraphs) {
        tel.timer -= dt;
        if (tel.timer <= 0) {
          this.events.push({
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
          const liveCol =
            this.biel.character === 'francis' && this.biel.francisColossus?.active
              ? this.biel.francisColossus
              : null;
          if (
            liveCol &&
            Boolean(tel.inSewer) === Boolean(liveCol.inSewer) &&
            Math.hypot(liveCol.x - tel.x, liveCol.z - tel.z) <= tel.radius + 0.8
          ) {
            this.applyDamageToColossus(
              tel.damage,
              tel.kind === 'void_rupture' || tel.kind === 'abyssal_nova',
            );
          }
          if (
            Boolean(tel.inSewer) === Boolean(this.biel.inSewer) &&
            Math.hypot(this.biel.x - tel.x, this.biel.z - tel.z) <=
              tel.radius + 0.35
          ) {
            if (
              tel.kind === 'slam' ||
              tel.kind === 'charge' ||
              tel.kind === 'void_rupture' ||
              tel.kind === 'abyssal_nova'
            ) {
              this.applyPlayerCrowdControl(tel.kind);
            }
            this.applyDamageToBiel(
              tel.damage,
              tel.kind === 'void_rupture' || tel.kind === 'abyssal_nova',
              telOwner?.x ?? tel.x,
              telOwner?.z ?? tel.z,
            );
          }
        } else {
          nextTelegraphs.push(tel);
        }
      }
      this.enemyTelegraphs = nextTelegraphs;
    }

    const playerZone = getZoneFromCoords(this.biel.x, this.biel.z);

    const temporalSnapbacks: Array<{ fromX: number; fromZ: number; toX: number; toZ: number; inSewer?: boolean }> = [];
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
        if ((ann.semente ?? 0) <= 0 && (ann.coordenada ?? 0) <= 0 && (ann.instante ?? 0) <= 0) {
          enemy.bielAnnotations = undefined;
        }
      }
      if (enemy.bielTemporalMark) {
        enemy.bielTemporalMark.remaining -= dt;
        if (enemy.bielTemporalMark.remaining <= 0) {
          const mark = enemy.bielTemporalMark;
          const fromX = enemy.x;
          const fromZ = enemy.z;
          const [toX, toZ] = this.constrainEnemyPosition(enemy, mark.recordX, mark.recordZ);
          if (!(this.devTestMode && this.devEnemiesPassive)) {
            enemy.x = toX;
            enemy.z = toZ;
          }
          temporalSnapbacks.push({ fromX, fromZ, toX, toZ, inSewer: enemy.inSewer });
          delete enemy.bielTemporalMark;
        }
      }

      if (this.devTestMode && this.devEnemiesPassive) {
        enemy.x = enemy.homeX;
        enemy.z = enemy.homeZ;
        enemy.yaw = 0;
        continue;
      }

      // Transição para Fase 2 dos Chefes abaixo de 50% de HP
      if (
        enemy.isBoss &&
        (enemy.phase ?? 1) === 1 &&
        enemy.hp > 0 &&
        enemy.hp <= enemy.maxHp * 0.5
      ) {
        enemy.phase = 2;
        enemy.speed = Number((enemy.speed * 1.22).toFixed(2));
        enemy.actionCooldown = Math.min(enemy.actionCooldown, 0.45);
        this.events.push({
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

      const liveCol =
        this.biel.character === 'francis' && this.biel.francisColossus?.active
          ? this.biel.francisColossus
          : null;
      const samePlaneBiel = Boolean(enemy.inSewer) === Boolean(this.biel.inSewer);
      const samePlaneCol = liveCol ? Boolean(enemy.inSewer) === Boolean(liveCol.inSewer) : false;

      const distBielOnly = samePlaneBiel
        ? Math.hypot(this.biel.x - enemy.x, this.biel.z - enemy.z)
        : Infinity;
      const distColOnly =
        liveCol && samePlaneCol
          ? Math.hypot(liveCol.x - enemy.x, liveCol.z - enemy.z)
          : Infinity;
      const targetIsColossus = Boolean(liveCol && samePlaneCol && distColOnly <= distBielOnly);
      const targetX = targetIsColossus ? liveCol!.x : this.biel.x;
      const targetZ = targetIsColossus ? liveCol!.z : this.biel.z;
      const targetZone = getZoneFromCoords(targetX, targetZ);
      const targetDistAltar = enemy.inSewer
        ? Infinity
        : Math.hypot(targetX - ALTAR_POS.x, targetZ - ALTAR_POS.z);

      const samePlane = targetIsColossus ? samePlaneCol : samePlaneBiel;
      const canChase = !samePlane
        ? false
        : enemy.inSewer
          ? true
          : enemy.zone === 1
            ? targetDistAltar > ALTAR_RADIUS + 2.5 && targetZ > -24.5
            : enemy.zone === 2
              ? targetZ <= -24.5 && targetZ > -91.5
              : enemy.zone === 3
                ? targetZ <= -91.5 && targetZ > -187.5
                : targetZone === enemy.zone;

      const dx = targetX - enemy.x;
      const dz = targetZ - enemy.z;
      const distBiel = samePlane ? Math.hypot(dx, dz) : Infinity;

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
        const tx = canChase && distBiel < aggroRadius ? targetX : enemy.homeX;
        const tz = canChase && distBiel < aggroRadius ? targetZ : enemy.homeZ;
        const tdx = tx - enemy.x;
        const tdz = tz - enemy.z;
        const tdist = Math.hypot(tdx, tdz);

        if (canChase && distBiel < aggroRadius && isRangedKind && distBiel < 4.8) {
          // Mantém distância de segurança ao atirar
          const bvx = -dx / Math.max(0.05, distBiel);
          const bvz = -dz / Math.max(0.05, distBiel);
          const moveScale = (enemy.slowTimer ?? 0) > 0 ? 0.55 : 1.0;
          enemy.x += bvx * enemy.speed * 0.72 * nightSpeedMult * moveScale * dt;
          enemy.z += bvz * enemy.speed * 0.72 * nightSpeedMult * moveScale * dt;
          enemy.yaw = Math.atan2(dx, dz);
        } else if (tdist > (isRangedKind && canChase ? 6.2 : 0.45)) {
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
          Math.max(0.55, enemy.radius * 0.6),
        );
        enemy.x = sx;
        enemy.z = sz;
      } else if (enemy.zone === 1) {
        const [zx, zz] = resolveZone1ActorObstacles(
          enemy.x,
          enemy.z,
          Math.max(0, enemy.radius - 0.45),
        );
        enemy.x = Math.max(-21.0, Math.min(21.0, zx));
        enemy.z = Math.max(-19.5, Math.min(19.5, zz));
      } else if (enemy.zone === 2) {
        const [zx, zz] = resolveZone2ActorObstacles(
          enemy.x,
          enemy.z,
          Math.max(0, enemy.radius - 0.45),
        );
        enemy.x = Math.max(-30.0, Math.min(30.0, zx));
        enemy.z = Math.max(-84.5, Math.min(-30.5, zz));
      } else if (enemy.zone === 3) {
        const [zx, zz] = resolveZone3ActorObstacles(
          enemy.x,
          enemy.z,
          Math.max(0, enemy.radius - 0.45),
        );
        enemy.x = Math.max(-43.0, Math.min(43.0, zx));
        enemy.z = Math.max(-177.0, Math.min(-97.5, zz));
      } else if (enemy.zone === 5 || enemy.zone === 6 || enemy.zone === 7) {
        const [fx, fz] = resolveSingleForestCollisions(
          enemy.zone,
          enemy.x,
          enemy.z,
        );
        enemy.x = fx;
        enemy.z = fz;
      }

      // Habilidades ativas de inimigos e chefes (projéteis, investidas e golpes telegrafados)
      if (!stunned && canChase && distBiel < aggroRadius && (enemy.actionCooldown ?? 0) <= 0) {
        this.triggerEnemyCombatAction(
          enemy,
          targetX,
          targetZ,
          distBiel,
          nightDmgMult,
          nightCdMult,
        );
      }

      if (!stunned && samePlane && distBiel <= enemy.radius + (targetIsColossus ? 1.15 : 0.65) && enemy.attackTimer <= 0) {
        enemy.attackTimer = 0.85 * nightCdMult;
        if (targetIsColossus) {
          this.applyDamageToColossus(
            enemy.contactDamage * nightDmgMult,
            enemy.isBoss || enemy.zone >= 2,
          );
        } else {
          this.applyDamageToBiel(
            enemy.contactDamage * nightDmgMult,
            enemy.isBoss || enemy.zone >= 2,
            enemy.x,
            enemy.z,
          );
        }
      }
    }

    if (temporalSnapbacks.length > 0) {
      this.events.push({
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

    if (this.devTestMode && this.devInvincible) {
      this.biel.hp = this.biel.maxHp;
    }

    if (this.biel.hp <= 0) {
      if (this.biel.francisColossus?.active) {
        this.recallFrancisColossus(false, true);
      }
      this.francisTectonicDash = null;
      this.clearMartinsTransientStates(true);
      this.clearTaigaTransientStates(false); // Transformação em tigresa permanece permanente após morrer/renascer
      if (u.ressurgimento > 0 && this.biel.reviveReady) {
        this.biel.reviveReady = false;
        const revivePct = Math.min(1.0, 0.45 + (u.ressurgimento - 1) * 0.15);
        this.biel.hp = Math.max(10, Math.round(this.biel.maxHp * revivePct));
        this.biel.shield = maxShield;
        this.biel.invulnTimer = 1.6;
        this.events.push({ type: 'BielRevived' });
      } else {
        this.biel.hp = this.biel.maxHp;
        this.biel.shield = maxShield;
        this.biel.francisMountainShield = 0;
        this.biel.francisMountainSkinTimer = 0;
        this.biel.francisExhaustionTimer = 0;
        this.biel.reviveReady = u.ressurgimento > 0;
        this.biel.inSewer = false;
        this.biel.dashTimer = 0;
        if (this.biel.returnPoint === 'cidade') {
          this.biel.x = CITY_ALTAR_POS.x;
          this.biel.z = CITY_ALTAR_POS.z + 3.2;
        } else {
          this.biel.x = ALTAR_POS.x + 3.0;
          this.biel.z = ALTAR_POS.z;
        }
        const keep = Math.floor(this.biel.carriedDrops.length / 2);
        this.biel.carriedDrops = this.biel.carriedDrops.slice(0, keep);
        this.events.push({ type: 'BielRespawned' });
      }
    }

    const pullRadius = 3.4 + u.magnetismo * 1.2;
    const pullSpeed = 10.5 + u.magnetismo * 2.2;
    const nextDrops: GroundDrop[] = [];
    for (const drop of this.drops) {
      drop.age += dt;
      if (Boolean(drop.inSewer) !== Boolean(this.biel.inSewer)) {
        if (drop.age < 90.0) nextDrops.push(drop);
        continue;
      }
      const dx = this.biel.x - drop.x;
      const dz = this.biel.z - drop.z;
      const dist = Math.hypot(dx, dz);
      const hasSpace = this.biel.carriedDrops.length < this.biel.maxCarry;

      if (hasSpace && dist < pullRadius) {
        const pull = Math.min(dist, pullSpeed * dt);
        if (dist > 0.01) {
          drop.x += (dx / dist) * pull;
          drop.z += (dz / dist) * pull;
        }
      }

      if (hasSpace && dist < 1.15) {
        this.biel.carriedDrops.push(drop.kind);
        this.events.push({ type: 'DropCollected', kind: drop.kind });
      } else if (drop.age < 90.0) {
        nextDrops.push(drop);
      }
    }
    this.drops = nextDrops;

    if (this.devTestMode) {
      const remaining: typeof this.devRespawnQueue = [];
      for (const slot of this.devRespawnQueue) {
        slot.timer -= dt;
        if (slot.timer <= 0) {
          this.spawnDevSlot(slot.kind, slot.homeX, slot.homeZ);
        } else {
          remaining.push(slot);
        }
      }
      this.devRespawnQueue = remaining;
      return;
    }

    const z1RegularCount = this.enemies.filter(
      (e) => e.zone === 1 && !e.isBoss && !e.inSewer,
    ).length;
    if (z1RegularCount < 6) {
      this.spawnTimerZ1 += dt;
      if (this.spawnTimerZ1 >= 4.0) {
        this.spawnTimerZ1 = 0;
        this.spawnEnemy(1);
      }
    }
    const hasZ1Boss = this.enemies.some(
      (e) => e.kind === 'TitaClareira' && !e.customName && !e.inSewer,
    );
    if (!hasZ1Boss) {
      this.bossTimerZ1 += dt;
      if (this.bossTimerZ1 >= 60.0) {
        this.bossTimerZ1 = 0;
        this.spawnBoss(1);
      }
    }

    const z2RegularCount = this.enemies.filter(
      (e) => e.zone === 2 && !e.isBoss && !e.inSewer,
    ).length;
    if (z2RegularCount < 8) {
      this.spawnTimerZ2 += dt;
      if (this.spawnTimerZ2 >= 4.5) {
        this.spawnTimerZ2 = 0;
        this.spawnEnemy(2);
      }
    }
    const hasZ2Boss = this.enemies.some(
      (e) => e.kind === 'SenhorObsidiana' && !e.customName && !e.inSewer,
    );
    if (!hasZ2Boss) {
      this.bossTimerZ2 += dt;
      if (this.bossTimerZ2 >= 75.0) {
        this.bossTimerZ2 = 0;
        this.spawnBoss(2);
      }
    }

    const z3RegularCount = this.enemies.filter(
      (e) => e.zone === 3 && !e.isBoss && !e.inSewer,
    ).length;
    if (z3RegularCount < 11) {
      this.spawnTimerZ3 += dt;
      if (this.spawnTimerZ3 >= 4.2) {
        this.spawnTimerZ3 = 0;
        this.spawnEnemy(3);
      }
    }
    const hasZ3Boss = this.enemies.some(
      (e) => e.kind === 'MonarcaAbissal' && !e.customName && !e.inSewer,
    );
    if (!hasZ3Boss) {
      this.bossTimerZ3 += dt;
      if (this.bossTimerZ3 >= 90.0) {
        this.bossTimerZ3 = 0;
        this.spawnBoss(3);
      }
    }

    // Floresta 5 (Oeste)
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

    // Floresta 6 (Norte)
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

    // Floresta 7 (Leste)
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

    // Esgoto da Cidade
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

    // Criaturas exclusivas da Noite nas zonas externas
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
      // Ao amanhecer, caçadores noturnos não engajados se dissipam
      this.enemies = this.enemies.filter((e) => {
        if (!e.isNocturnal) return true;
        const d = Math.hypot(e.x - this.biel.x, e.z - this.biel.z);
        return !this.biel.inSewer && d <= 12.0;
      });
    }
  }

  private triggerEnemyCombatAction(
    enemy: EnemyState,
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

      // SenhorObsidiana e mini-chefes restantes (Colosso, Guardião Z7, Rei dos Esgotos)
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

    // Inimigos comuns com papéis táticos distintos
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
      const bolts = 3;
      for (let i = 0; i < bolts; i++) {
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
    } else {
      // GolemBroto, GuardiaoObsidiana, ColossoCarmesim: golpe telegrafado no chão
      if (distTarget <= 4.4) {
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
  }

  private clampZone1(x: number, z: number, radiusExtra = 0): [number, number] {
    return resolveZone1ActorObstacles(x, z, radiusExtra);
  }

  private clampZone2(x: number, z: number, radiusExtra = 0): [number, number] {
    return resolveZone2ActorObstacles(x, z, radiusExtra);
  }

  private clampZone3(x: number, z: number, radiusExtra = 0): [number, number] {
    return resolveZone3ActorObstacles(x, z, radiusExtra);
  }

  private clampZone4(x: number, z: number): [number, number] {
    return resolveCityCollisions(x, z);
  }

  private constrainPosition(x: number, z: number): [number, number] {
    return this.constrainActorPosition(
      this.biel.x,
      this.biel.z,
      x,
      z,
      Boolean(this.biel.inSewer),
      this.getActiveCharacterFormMeta().collisionRadiusExtra,
    );
  }

  private constrainActorPosition(
    prevX: number,
    prevZ: number,
    x: number,
    z: number,
    inSewer = false,
    radiusExtra = 0,
  ): [number, number] {
    if (inSewer) {
      return resolveSewerStaticCollisions(x, z, 0.65 + radiusExtra);
    }

    if (prevZ >= -21.2) {
      if (z < -21.2) {
        if (this.zone2Unlocked && Math.abs(x) <= 3.6) {
          return [x, z];
        }
        return [Math.max(-22.0, Math.min(22.0, x)), -21.2];
      }
      return this.clampZone1(x, z, radiusExtra);
    }

    if (prevZ > -28.0) {
      if (z >= -21.2) return this.clampZone1(x, z, radiusExtra);
      if (z <= -28.0) return this.clampZone2(x, z, radiusExtra);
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
      return this.clampZone2(x, z, radiusExtra);
    }

    if (prevZ > -95.0) {
      if (z >= -86.5) return this.clampZone2(x, z, radiusExtra);
      if (z <= -95.0) return this.clampZone3(x, z, radiusExtra);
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
      return this.clampZone3(x, z, radiusExtra);
    }

    if (prevZ > -192.0) {
      if (z >= -182.0) return this.clampZone3(x, z, radiusExtra);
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
    if (!this.isEndgameUnlocked()) {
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

  private spawnNocturnalEnemy(zone: ZoneId): void {
    const id = this.allocId();
    const rx = this.nextRand();
    const rz = this.nextRand();
    let x = 0;
    let z = 0;
    let kind: EnemyKind = 'EspectroAmetista';
    let customName = 'Espectro Lunar';
    let hp = 210;
    let speed = 3.3;
    let radius = 0.88;
    let contactDamage = 18;

    if (zone === 1) {
      [x, z] = resolveZone1ActorObstacles(-17.0 + rx * 34.0, -16.0 + rz * 30.0, 0.5);
      if (Math.hypot(x - ALTAR_POS.x, z - ALTAR_POS.z) < 9.0) {
        x = 12.0;
        z = -8.0;
      }
      kind = 'EspectroAmetista';
      customName = 'Espectro Lunar';
      hp = 195;
      speed = 3.2;
      contactDamage = 18;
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
      contactDamage = 48;
    } else if (zone === 5 || zone === 6 || zone === 7) {
      const b = FOREST_ZONE_BOUNDS[zone];
      [x, z] = resolveSingleForestCollisions(
        zone,
        b.minX + 8 + rx * (b.maxX - b.minX - 16),
        b.minZ + 8 + rz * (b.maxZ - b.minZ - 16),
      );
      kind = zone === 6 ? 'SentinelaRunica' : 'AranhaAbissal';
      customName = 'Caçador Noturno';
      hp = zone === 6 ? 780 : 620;
      speed = 3.45;
      contactDamage = zone === 6 ? 44 : 38;
    }

    this.enemies.push({
      id,
      kind,
      customName,
      isBoss: false,
      isNocturnal: true,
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
      actionCooldown: 0.9,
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
      actionCooldown: 1.2,
      hitFlash: 0,
      homeX: x,
      homeZ: z,
    });
  }

  private spawnBoss(zone: ZoneId): void {
    const id = this.allocId();
    const asc = this.getBossAscensionScale();
    const tierOpt = asc.tier > 0 ? asc.tier : undefined;
    if (zone === 1) {
      const hp = Math.round(680 * asc.hpMult);
      this.enemies.push({
        id,
        kind: 'TitaClareira',
        isBoss: true,
        phase: 1,
        ascensionTier: tierOpt,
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
        actionCooldown: 1.2,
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
        ascensionTier: tierOpt,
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
        actionCooldown: 1.2,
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
        ascensionTier: tierOpt,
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
        actionCooldown: 1.2,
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
        ascensionTier: tierOpt,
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
        actionCooldown: 1.2,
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
        ascensionTier: tierOpt,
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
        actionCooldown: 1.2,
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
        ascensionTier: tierOpt,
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
        actionCooldown: 1.2,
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
      const speed = kind === 'SlimeMusgo' ? 2.3 : 1.75;
      const radius = kind === 'SlimeMusgo' ? 0.72 : 0.95;
      const contactDamage = kind === 'SlimeMusgo' ? 9 : 15;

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
        speed,
        radius,
        contactDamage,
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
      const speed = kind === 'EspectroAmetista' ? 3.1 : 2.0;
      const radius = kind === 'EspectroAmetista' ? 0.85 : 1.15;
      const contactDamage = kind === 'EspectroAmetista' ? 22 : 34;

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
        speed,
        radius,
        contactDamage,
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
      const speed =
        kind === 'AranhaAbissal'
          ? 3.55
          : kind === 'SentinelaRunica'
            ? 2.65
            : 1.95;
      const radius =
        kind === 'AranhaAbissal'
          ? 0.85
          : kind === 'SentinelaRunica'
            ? 0.95
            : 1.22;
      const contactDamage =
        kind === 'AranhaAbissal'
          ? 27
          : kind === 'SentinelaRunica'
            ? 36
            : 50;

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
        speed,
        radius,
        contactDamage,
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
      const speed =
        kind === 'AranhaAbissal'
          ? 3.45
          : kind === 'EspectroAmetista'
            ? 3.05
            : kind === 'SentinelaRunica'
              ? 2.65
              : 2.05;
      const radius =
        kind === 'ColossoCarmesim'
          ? 1.22
          : kind === 'GuardiaoObsidiana'
            ? 1.15
            : 0.92;
      const contactDamage =
        kind === 'ColossoCarmesim'
          ? 48
          : kind === 'GuardiaoObsidiana'
            ? 38
            : kind === 'SentinelaRunica'
              ? 34
              : 28;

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
        speed,
        radius,
        contactDamage,
        attackTimer: 0,
        hitFlash: 0,
        homeX: x,
        homeZ: z,
      });
    }
  }

  public getHudSnapshot(): HudSnapshot {
    const distAltar = this.biel.inSewer
      ? Infinity
      : Math.hypot(this.biel.x - ALTAR_POS.x, this.biel.z - ALTAR_POS.z);
    const carryValue = this.biel.carriedDrops.reduce(
      (sum, d) => sum + DROP_META[d].gold,
      0,
    );
    const currentZone: ZoneId = this.biel.inSewer
      ? 4
      : getZoneFromCoords(this.biel.x, this.biel.z);
    const boss = this.enemies.find(
      (e) =>
        e.isBoss &&
        Boolean(e.inSewer) === Boolean(this.biel.inSewer) &&
        (this.biel.inSewer || e.zone === currentZone),
    );

    const nearBarrier =
      !this.biel.inSewer &&
      !this.zone2Unlocked &&
      this.biel.z <= -16.0 &&
      this.biel.z >= -25.0 &&
      Math.abs(this.biel.x) <= 7.5;

    const nearBarrier3 =
      !this.biel.inSewer &&
      this.zone2Unlocked &&
      !this.zone3Unlocked &&
      this.biel.z <= -80.5 &&
      this.biel.z >= -90.0 &&
      Math.abs(this.biel.x) <= 8.0;

    const nearBarrier4 =
      !this.biel.inSewer &&
      this.zone3Unlocked &&
      !this.zone4Unlocked &&
      this.biel.z <= -175.0 &&
      this.biel.z >= -184.5 &&
      Math.abs(this.biel.x) <= 8.5;

    const nearbyNpcId = this.biel.inSewer ? null : this.getNearbyNpcId();
    const nearNpc = nearbyNpcId
      ? (() => {
          const def = NPC_DEFINITIONS[nearbyNpcId];
          const entry = this.quests[nearbyNpcId];
          const bossDefeated = isZoneBossDefeated(def.zone, {
            zone1BossDefeated: this.zone1BossDefeated,
            zone2BossDefeated: this.zone2BossDefeated,
            zone3BossDefeated: this.zone3BossDefeated,
          });
          const resolved = resolveNpcQuestView(nearbyNpcId, entry, bossDefeated);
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
        })()
      : null;

    const nearbyChest = this.getNearbyChest();
    const nearChest: NearbyChestHudInfo | null = nearbyChest
      ? {
          id: nearbyChest.id,
          tier: nearbyChest.tier,
          ready: nearbyChest.cooldown <= 0,
          cooldown: Number(nearbyChest.cooldown.toFixed(1)),
        }
      : null;

    const unlockedSkills = sanitizeUnlockedSkills(this.biel.unlockedSkills);
    const equippedSkills = sanitizeEquippedSkills(
      this.biel.equippedSkills,
      unlockedSkills,
    );

    return {
      character: this.biel.character,
      hp: Math.ceil(this.biel.hp),
      maxHp: Math.ceil(this.biel.maxHp),
      gold: this.biel.gold,
      carriedDrops: [...this.biel.carriedDrops],
      maxCarry: this.biel.maxCarry,
      carryValue,
      zone: currentZone,
      zone1BossDefeated: this.zone1BossDefeated,
      zone2BossDefeated: this.zone2BossDefeated,
      zone3BossDefeated: this.zone3BossDefeated,
      zone2Unlocked: this.zone2Unlocked,
      zone2UnlockCost: ZONE2_UNLOCK_COST,
      zone3Unlocked: this.zone3Unlocked,
      zone3UnlockCost: ZONE3_UNLOCK_COST,
      zone4Unlocked: this.zone4Unlocked,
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
      nearAltar: !this.biel.inSewer && distAltar <= ALTAR_RADIUS + 1.2,
      nearCityAltar: !this.biel.inSewer && this.isNearCityAltar(),
      nearBarrier,
      nearBarrier3,
      nearBarrier4,
      returnPoint: this.biel.returnPoint,
      damage: Math.round(this.getEffectiveBaseDamage()),
      fireRate: Number(this.getEffectiveFireRate().toFixed(1)),
      speed: Number(this.getEffectiveSpeed().toFixed(1)),
      returnCooldown: Number(this.biel.returnCooldown.toFixed(1)),
      returnMaxCooldown: Number(this.getReturnMaxCooldown().toFixed(1)),
      dashCooldown: Number((this.biel.dashCooldown ?? 0).toFixed(1)),
      dashMaxCooldown: this.getDashMaxCooldown(),
      activeBuffs: (this.biel.activeBuffs ?? []).map((b) => ({
        ...b,
        remaining: Number(b.remaining.toFixed(1)),
      })),
      inSewer: Boolean(this.biel.inSewer),
      nearChest,
      bielSkillCooldowns:
        this.biel.character === 'francis' && this.biel.francisColossus?.active
          ? {
              bolaDeFogo: Number(
                (this.biel.francisColossus.skillCooldowns?.bolaDeFogo ?? 0).toFixed(1),
              ),
              estacaDeGelo: Number(
                (this.biel.francisColossus.skillCooldowns?.estacaDeGelo ?? 0).toFixed(1),
              ),
              laminaDeAgua: Number(
                (this.biel.francisColossus.skillCooldowns?.laminaDeAgua ?? 0).toFixed(1),
              ),
              chuvaDePedras: 0,
            }
          : {
              bolaDeFogo: Number((this.biel.bielSkillCooldowns?.bolaDeFogo ?? 0).toFixed(1)),
              estacaDeGelo: Number((this.biel.bielSkillCooldowns?.estacaDeGelo ?? 0).toFixed(1)),
              laminaDeAgua: Number((this.biel.bielSkillCooldowns?.laminaDeAgua ?? 0).toFixed(1)),
              chuvaDePedras: Number((this.biel.bielSkillCooldowns?.chuvaDePedras ?? 0).toFixed(1)),
            },
      bielSkillMaxCooldowns: this.getBielSkillMaxCooldowns(),
      bielSkillRecast: this.getBielSkillRecastState(),
      unlockedSkills,
      equippedSkills,
      upgrades: { ...this.biel.upgrades },
      totalKills: this.totalKills,
      upgradeCosts: buildUpgradeCosts(this.biel.upgrades),
      mode: this.mode,
      devInvincible: this.devTestMode ? this.devInvincible : undefined,
      devEnemiesPassive: this.devTestMode ? this.devEnemiesPassive : undefined,
      devCharacterForms:
        this.devTestMode && getCharacterForms(this.biel.character).length > 1
          ? getCharacterForms(this.biel.character)
          : undefined,
      devCurrentFormId:
        this.devTestMode && getCharacterForms(this.biel.character).length > 1
          ? this.getActiveCharacterFormMeta().id
          : undefined,
      quests: sanitizeQuestMap(this.quests),
      nearNpc,
      endgameUnlocked: this.isEndgameUnlocked(),
      endgameBossTier: this.endgameBossTier,
      comboStep: this.biel.comboStep ?? 0,
      francisGraniteStacks: this.biel.francisGraniteStacks ?? 0,
      francisMountainSkinTimer: Number((this.biel.francisMountainSkinTimer ?? 0).toFixed(1)),
      francisMountainShield: Math.ceil(this.biel.francisMountainShield ?? 0),
      francisExhaustionTimer: Number((this.biel.francisExhaustionTimer ?? 0).toFixed(1)),
      francisColossus: this.biel.francisColossus?.active
        ? {
            ...this.biel.francisColossus,
            hp: Math.max(0, Math.ceil(this.biel.francisColossus.hp)),
            maxHp: Math.ceil(this.biel.francisColossus.maxHp),
            shield: Math.ceil(this.biel.francisColossus.shield ?? 0),
            timer: Number(Math.max(0, this.biel.francisColossus.timer).toFixed(1)),
          }
        : null,
      martinsCadenceStacks: this.biel.martinsCadenceStacks ?? 0,
      martinsCadenceTimer: Number((this.biel.martinsCadenceTimer ?? 0).toFixed(1)),
      martinsLastStrikeForm: this.biel.martinsLastStrikeForm ?? 'soco',
      martinsStepReachBuffTimer: Number((this.biel.martinsStepReachBuffTimer ?? 0).toFixed(1)),
      martinsGuardTimer: Number((this.biel.martinsGuardTimer ?? 0).toFixed(1)),
      martinsGuardBlocked: Boolean(this.biel.martinsGuardBlocked),
      martinsGuardCounterTimer: Number((this.biel.martinsGuardCounterTimer ?? 0).toFixed(1)),
      martinsCapoeiraStep: this.biel.martinsCapoeiraStep ?? 0,
      martinsUltTimer: Number((this.biel.martinsUltTimer ?? 0).toFixed(1)),
      martinsUltEmpowered: Boolean(this.biel.martinsUltEmpowered),
      taigaEssence: Math.floor((this.biel.taigaEssence ?? 0) + 1e-6),
      taigaTigerForm: Boolean(this.biel.taigaTigerForm),
      taigaQRecastTimer: Number((this.biel.taigaQRecastTimer ?? 0).toFixed(1)),
      taigaGuardTimer: Number((this.biel.taigaGuardTimer ?? 0).toFixed(1)),
      taigaGuardShield: Math.ceil(this.biel.taigaGuardShield ?? 0),
      taigaGuardStoredEnergy: Math.round(this.biel.taigaGuardStoredEnergy ?? 0),
      taigaRoarWindupTimer: Number((this.biel.taigaRoarWindupTimer ?? 0).toFixed(1)),
      taigaPredatorHasteTimer: Number((this.biel.taigaPredatorHasteTimer ?? 0).toFixed(1)),
      taigaPredatorExecActive: Boolean(this.biel.taigaPredatorExecActive),
      connectedPlayers: [],
    };
  }
}
