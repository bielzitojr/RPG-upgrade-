import type { PvaDebugHudSummary } from './pva/pvaTypes.ts';
import type { SlimeSoftBodyConfig } from './slimeSoftBody.ts';
import type { TigerTailPhysicsConfig } from './tigerTailPhysics.ts';

export type { SlimeSoftBodyConfig, TigerTailPhysicsConfig };

export interface CharacterFormMeta {
  id: string;
  label: string;
  subtitle: string;
  speedMultiplier: number;
  collisionRadiusExtra: number;
}

export type ZoneId = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface CityBoxObstacle {
  x: number;
  z: number;
  hx: number;
  hz: number;
}

export interface CityCircleObstacle {
  x: number;
  z: number;
  r: number;
}

export type ReturnPoint = 'clareira' | 'cidade';

export type PlatformKind = 'pc' | 'mobile';

export type GameMode = 'solo' | 'crossplay' | 'devtest';

export type CharacterId =
  | 'biel'
  | 'ariana'
  | 'ely'
  | 'martins'
  | 'francis'
  | 'anchie'
  | 'baldur'
  | 'harley'
  | 'sandra'
  | 'taiga'
  | 'teka'
  | 'theo';

export type SpeciesKind = 'Humana' | 'Vampira';

export type AttackStyle = 'distancia' | 'corpo_a_corpo';

export type EnemyKind =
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

export type DropKind =
  | 'EssenciaVerde'
  | 'LascaQuartzo'
  | 'CristalEtereo'
  | 'NucleoArcano';

export type UpgradeCategory =
  | 'ofensivo'
  | 'mobilidade'
  | 'defensivo'
  | 'progressao'
  | 'utilidade';

export type UpgradeKind =
  | 'PoderArcano'
  | 'Cadencia'
  | 'Precisao'
  | 'DanoCritico'
  | 'Perfuracao'
  | 'AreaDeEfeito'
  | 'Alcance'
  | 'Multidisparo'
  | 'Ricochete'
  | 'DanoContinuo'
  | 'Agilidade'
  | 'Aceleracao'
  | 'Esquiva'
  | 'VelocidadeDeAtaque'
  | 'Impulso'
  | 'Vitalidade'
  | 'Regeneracao'
  | 'Armadura'
  | 'Resistencia'
  | 'Escudo'
  | 'Tenacidade'
  | 'Ressurgimento'
  | 'Sorte'
  | 'Experiencia'
  | 'Ganancia'
  | 'Magnetismo'
  | 'Descoberta'
  | 'Reciclagem'
  | 'Mochila'
  | 'Duracao'
  | 'ReducaoDeRecarga'
  | 'Invocacao'
  | 'Aura'
  | 'Drenagem'
  | 'Explosao'
  | 'Execucao';

export type NpcId = 'npc_p1' | 'npc_p2' | 'npc_p3';

export type QuestStatus = 'available' | 'active' | 'ready' | 'completed';

export type QuestStage = 'main' | 'extra';

export interface QuestStateEntry {
  status: QuestStatus;
  progress: number;
  extraStatus?: QuestStatus;
  extraProgress?: number;
}

export type QuestStateMap = Record<NpcId, QuestStateEntry>;

export interface NearbyNpcHudInfo {
  id: NpcId;
  name: string;
  role: string;
  zone: ZoneId;
  accentColor: string;
  stage: QuestStage;
  bossDefeated: boolean;
  extraUnlocked: boolean;
  questTitle: string;
  questDescription: string;
  rewardGold: number;
  targetKills: number;
  progress: number;
  status: QuestStatus;
}

export type CityNpcServiceKind =
  | 'heal_free'
  | 'heal_snack'
  | 'heal_paid'
  | 'heal_arcane'
  | 'sell_drops'
  | 'open_upgrades'
  | 'open_skills'
  | 'fountain_wish';

export interface NearbyCityNpcHudInfo {
  id: string;
  name: string;
  role: string;
  accentColor: string;
  hasService: boolean;
  serviceLabel?: string;
}

export interface DayNightHudInfo {
  timeOfDay: number;
  clockText: string;
  phaseLabel: 'Madrugada' | 'Amanhecer' | 'Dia' | 'Entardecer' | 'Noite';
  isNight: boolean;
  stormActive?: boolean;
}

export interface NearbyDoorHudInfo {
  buildingId: string;
  name: string;
  kind: string;
  residents: Array<{
    id: string;
    name: string;
    atHome: boolean;
  }>;
}

export interface ActiveInteriorHudInfo {
  buildingId: string;
  name: string;
  kind: string;
  nearExitDoor: boolean;
  residentsCount: number;
}

export interface ActiveSewerHudInfo {
  name: string;
  nearExit: boolean;
}

export interface Upgrades {
  poderArcano: number;
  cadencia: number;
  precisao: number;
  danoCritico: number;
  perfuracao: number;
  areaDeEfeito: number;
  alcance: number;
  multidisparo: number;
  ricochete: number;
  danoContinuo: number;
  agilidade: number;
  aceleracao: number;
  esquiva: number;
  velocidadeDeAtaque: number;
  impulso: number;
  vitalidade: number;
  regeneracao: number;
  armadura: number;
  resistencia: number;
  escudo: number;
  tenacidade: number;
  ressurgimento: number;
  sorte: number;
  experiencia: number;
  ganancia: number;
  magnetismo: number;
  descoberta: number;
  reciclagem: number;
  mochila: number;
  duracao: number;
  reducaoDeRecarga: number;
  invocacao: number;
  aura: number;
  drenagem: number;
  explosao: number;
  execucao: number;
}

export type BielSkillId =
  | 'bolaDeFogo'
  | 'estacaDeGelo'
  | 'laminaDeAgua'
  | 'chuvaDePedras';

export type BielSkillCooldowns = Record<BielSkillId, number>;

export type BielAnnotationKind = 'semente' | 'coordenada' | 'instante';

export type BielCorrelationKind =
  | 'jardim_impossivel'
  | 'paradoxo_espacial'
  | 'floracao_prematura'
  | 'tese_completa';

export interface BielEnemyAnnotations {
  semente?: number;
  coordenada?: number;
  instante?: number;
  coordPortalX?: number;
  coordPortalZ?: number;
}

export interface BielTemporalMark {
  ownerId: string;
  recordX: number;
  recordZ: number;
  remaining: number;
  duration: number;
  inSewer?: boolean;
}

export interface BielPortalPair {
  ownerId: string;
  inSewer?: boolean;
  ax: number;
  az: number;
  bx?: number;
  bz?: number;
  awaitingB: boolean;
  ttl: number;
  maxTtl: number;
}

export interface BielAxiomZone {
  id: number;
  ownerId: string;
  x: number;
  z: number;
  radius: number;
  timer: number;
  duration: number;
  damage: number;
  inSewer?: boolean;
}

export type MartinsStrikeForm = 'soco' | 'cotovelada' | 'chute';

export interface BielSkillRecastState {
  seedActive: boolean;
  portalAwaitingB: boolean;
  temporalActive: boolean;
  temporalRemaining?: number;
  francisColossusActive?: boolean;
  francisColossusRemaining?: number;
  martinsCapoeiraStep?: number;
  martinsGuardCounterReady?: boolean;
  martinsUltActive?: boolean;
  taigaQRecastActive?: boolean;
  taigaQRecastRemaining?: number;
  taigaGuardActive?: boolean;
  taigaGuardRemaining?: number;
  taigaTigerForm?: boolean;
}

export interface FrancisColossusState {
  active: boolean;
  ownerId?: string;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  shield?: number;
  maxShield?: number;
  timer: number;
  maxDuration: number;
  transferredMaxHp?: number;
  armorBonus?: number;
  resBonus?: number;
  fortalezaTimer?: number;
  dashTimer?: number;
  dashVx?: number;
  dashVz?: number;
  castAnimTimer?: number;
  castSkillKind?: BielSkillId | null;
  castAnimDuration?: number;
  hurtFlash?: number;
  comboStep?: number;
  skillCooldowns?: {
    bolaDeFogo: number;
    estacaDeGelo: number;
    laminaDeAgua: number;
  };
  inSewer?: boolean;
}

export type CityBuffId =
  | 'taverna'
  | 'padaria'
  | 'arcano'
  | 'fonte'
  | 'templo';

export interface ActiveBuff {
  id: CityBuffId;
  label: string;
  description: string;
  remaining: number;
  duration: number;
}

export interface ChestState {
  id: string;
  zone: ZoneId;
  x: number;
  z: number;
  yaw: number;
  tier: 1 | 2 | 3;
  cooldown: number;
  maxCooldown: number;
  inSewer?: boolean;
}

export interface NearbyChestHudInfo {
  id: string;
  tier: 1 | 2 | 3;
  ready: boolean;
  cooldown: number;
}

export interface CharacterState {
  character: CharacterId;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  fireRate: number;
  maxCarry: number;
  attackCooldown: number;
  castAnimTimer: number;
  hurtFlash: number;
  returnCooldown: number;
  bielSkillCooldowns?: BielSkillCooldowns;
  unlockedSkills?: BielSkillId[];
  equippedSkills?: BielSkillId[];
  gold: number;
  carriedDrops: DropKind[];
  upgrades: Upgrades;
  returnPoint: ReturnPoint;
  shield?: number;
  maxShield?: number;
  shieldRegenDelay?: number;
  velX?: number;
  velZ?: number;
  dodgeCooldown?: number;
  dashCooldown?: number;
  dashTimer?: number;
  dashVx?: number;
  dashVz?: number;
  activeBuffs?: ActiveBuff[];
  inSewer?: boolean;
  reviveReady?: boolean;
  invulnTimer?: number;
  auraTimer?: number;
  summonTimer?: number;
  comboStep?: number;
  comboResetTimer?: number;
  francisGraniteStacks?: number;
  francisMountainSkinTimer?: number;
  francisMountainShield?: number;
  francisExhaustionTimer?: number;
  francisColossus?: FrancisColossusState | null;
  martinsCadenceStacks?: number;
  martinsCadenceTimer?: number;
  martinsLastStrikeForm?: MartinsStrikeForm;
  martinsStepReachBuffTimer?: number;
  martinsGuardTimer?: number;
  martinsGuardBlocked?: boolean;
  martinsGuardCounterTimer?: number;
  martinsCapoeiraStep?: number;
  martinsUltTimer?: number;
  martinsUltEmpowered?: boolean;
  taigaEssence?: number;
  taigaTigerForm?: boolean;
  taigaQRecastTimer?: number;
  taigaGuardTimer?: number;
  taigaGuardShield?: number;
  taigaGuardStoredEnergy?: number;
  taigaRoarWindupTimer?: number;
  taigaPredatorHasteTimer?: number;
  taigaPredatorExecActive?: boolean;
  taigaLeapActive?: boolean;
}

export interface RemotePlayerState {
  id: string;
  name: string;
  character: CharacterId;
  platform: PlatformKind;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  castAnimTimer: number;
  hurtFlash: number;
  zone: ZoneId;
  returnPoint?: ReturnPoint;
  inSewer?: boolean;
  invulnTimer?: number;
  francisGraniteStacks?: number;
  francisMountainSkinTimer?: number;
  francisMountainShield?: number;
  francisExhaustionTimer?: number;
  francisColossus?: FrancisColossusState | null;
  martinsCadenceStacks?: number;
  martinsLastStrikeForm?: MartinsStrikeForm;
  martinsStepReachBuffTimer?: number;
  martinsGuardTimer?: number;
  martinsGuardBlocked?: boolean;
  martinsCapoeiraStep?: number;
  martinsUltTimer?: number;
  martinsUltEmpowered?: boolean;
  taigaEssence?: number;
  taigaTigerForm?: boolean;
  taigaGuardTimer?: number;
  taigaGuardShield?: number;
  taigaRoarWindupTimer?: number;
  taigaPredatorHasteTimer?: number;
  taigaPredatorExecActive?: boolean;
  taigaLeapActive?: boolean;
}

export interface ArcaneOrb {
  id: number;
  kind:
    | 'arcane'
    | 'dream'
    | 'fireball'
    | 'ice_spike'
    | 'water_blade'
    | 'melee_wave'
    | 'herbario_seed';
  visualVariant?: 'biel_ink';
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  damage: number;
  ttl: number;
  ownerId?: string;
  pierceLeft?: number;
  ricochetLeft?: number;
  hitIds?: number[];
  extraRadius?: number;
  dotDps?: number;
  dotDuration?: number;
  lifestealRatio?: number;
  lifestealFlat?: number;
  execBonusPerMissing?: number;
  explosionRadius?: number;
  slowDuration?: number;
  knockbackDist?: number;
  inSewer?: boolean;
  stopsOnChampionOnly?: boolean;
  germinating?: boolean;
  germinationTimer?: number;
  germinationRadius?: number;
  portalEmpowered?: boolean;
  portalCrossed?: boolean;
}

export type BielAnimationShowcaseId =
  | 'caminhar'
  | 'correr'
  | 'ataque'
  | 'q_cast'
  | 'q_recarga'
  | 'w_portal1'
  | 'w_portal2'
  | 'w_atravessar'
  | 'e_cast'
  | 'e_recarga'
  | 'r_completo'
  | 'retorno'
  | 'dancar'
  | 'atordoado'
  | 'enraizado'
  | 'suprimido'
  | 'morte'
  | 'renascer';

export type FrancisAnimationShowcaseId =
  | 'caminhar'
  | 'correr'
  | 'ataque'
  | 'q_impacto'
  | 'w_pele'
  | 'e_investida'
  | 'r_colosso'
  | 'retorno'
  | 'dancar'
  | 'atordoado'
  | 'enraizado'
  | 'suprimido'
  | 'morte'
  | 'renascer'
  | 'col_caminhar'
  | 'col_correr'
  | 'col_ataque'
  | 'col_q'
  | 'col_w'
  | 'col_e'
  | 'col_atordoado'
  | 'col_enraizado'
  | 'col_suprimido'
  | 'col_morte';

export interface EnemyTelegraph {
  id: number;
  ownerId: number;
  kind: 'slam' | 'charge' | 'void_rupture' | 'abyssal_nova';
  x: number;
  z: number;
  radius: number;
  targetX?: number;
  targetZ?: number;
  timer: number;
  duration: number;
  damage: number;
  inSewer?: boolean;
}

export interface EnemyProjectile {
  id: number;
  kind: 'amethyst' | 'runic' | 'boss_emerald' | 'boss_void' | 'boss_crimson';
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  radius: number;
  damage: number;
  ttl: number;
  inSewer?: boolean;
}

export interface EnemyState {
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
  inSewer?: boolean;
  customName?: string;
  phase?: 1 | 2;
  actionCooldown?: number;
  chargeTimer?: number;
  chargeVx?: number;
  chargeVz?: number;
  isNocturnal?: boolean;
  ascensionTier?: number;
  rootTimer?: number;
  suspendTimer?: number;
  stunTimer?: number;
  portalCooldown?: number;
  bielAnnotations?: BielEnemyAnnotations;
  bielTemporalMark?: BielTemporalMark;
  taigaHuntMarkTimer?: number;
  taigaHuntMarkOwnerId?: string;
}

export interface GroundDrop {
  id: number;
  kind: DropKind;
  x: number;
  z: number;
  age: number;
  inSewer?: boolean;
}

export type GameEvent =
  | {
      type: 'BasicAttack';
      character: CharacterId;
      x: number;
      z: number;
      yaw: number;
      comboStep?: 1 | 2 | 3;
      meleeReach?: number;
      meleeArc?: number;
      playerId?: string;
      inSewer?: boolean;
    }
  | { type: 'EnemyHit'; x: number; z: number; inSewer?: boolean; byBielInk?: boolean }
  | {
      type: 'EnemyDefeated';
      x: number;
      z: number;
      kind: EnemyKind;
      isBoss?: boolean;
      customName?: string;
      zone?: ZoneId;
      inSewer?: boolean;
    }
  | { type: 'DropCollected'; kind: DropKind; playerId?: string }
  | { type: 'DropsSold'; count: number; goldEarned: number; atCity?: boolean; playerId?: string }
  | { type: 'UpgradePurchased'; kind: UpgradeKind; playerId?: string }
  | { type: 'ReturnUsed'; fromX: number; fromZ: number; toX: number; toZ: number; playerId?: string; character?: CharacterId }
  | { type: 'ReturnPointUpdated'; point: ReturnPoint; playerId?: string }
  | { type: 'BielHurt'; playerId?: string }
  | { type: 'BielRespawned'; playerId?: string }
  | { type: 'BielRevived'; playerId?: string }
  | { type: 'HeroDash'; character: CharacterId; x: number; z: number; yaw: number; playerId?: string; inSewer?: boolean }
  | { type: 'ChestOpened'; chestId: string; x: number; z: number; goldEarned: number; dropsCount: number; playerId?: string; inSewer?: boolean }
  | { type: 'CityBuffApplied'; buff: ActiveBuff; playerId?: string }
  | { type: 'OrbBlocked'; x: number; z: number; kind: ArcaneOrb['kind']; inSewer?: boolean; byBielInk?: boolean }
  | {
      type: 'EnemyTelegraphImpact';
      kind: EnemyTelegraph['kind'];
      x: number;
      z: number;
      radius: number;
      inSewer?: boolean;
    }
  | {
      type: 'BossPhaseChanged';
      name: string;
      phase: 2;
      x: number;
      z: number;
      inSewer?: boolean;
    }
  | {
      type: 'EndgameBossDefeated';
      name: string;
      ascensionTier: number;
      goldEarned: number;
      x: number;
      z: number;
      inSewer?: boolean;
    }
  | { type: 'Zone2Unlocked'; playerId?: string }
  | { type: 'Zone3Unlocked'; playerId?: string }
  | { type: 'Zone4Unlocked'; playerId?: string }
  | { type: 'QuestAccepted'; npcId: NpcId; title: string; playerId?: string }
  | { type: 'QuestCompleted'; npcId: NpcId; title: string; goldEarned: number; playerId?: string }
  | {
      type: 'BielSkillCast';
      skill: BielSkillId;
      x: number;
      z: number;
      targetX: number;
      targetZ: number;
      yaw: number;
      radius?: number;
      duration?: number;
      variant?: 'cast' | 'recast' | 'stepA' | 'stepB';
      playerId?: string;
      character?: CharacterId;
      inSewer?: boolean;
    }
  | { type: 'FireballExploded'; x: number; z: number; radius: number; inSewer?: boolean }
  | { type: 'RockImpact'; x: number; z: number; radius: number; inSewer?: boolean }
  | {
      type: 'BielSeedGerminated';
      x: number;
      z: number;
      radius: number;
      dirX?: number;
      dirZ?: number;
      projected?: boolean;
      empowered?: boolean;
      inSewer?: boolean;
    }
  | {
      type: 'BielPortalPlaced';
      step: 'A' | 'B';
      ax: number;
      az: number;
      bx?: number;
      bz?: number;
      inSewer?: boolean;
      playerId?: string;
    }
  | {
      type: 'BielPortalUsed';
      fromX: number;
      fromZ: number;
      toX: number;
      toZ: number;
      isEnemy?: boolean;
      inSewer?: boolean;
      playerId?: string;
    }
  | {
      type: 'BielTemporalCast';
      x: number;
      z: number;
      radius: number;
      duration: number;
      twinX?: number;
      twinZ?: number;
      inSewer?: boolean;
      playerId?: string;
    }
  | {
      type: 'BielTemporalSnapback';
      targets: Array<{ fromX: number; fromZ: number; toX: number; toZ: number }>;
      inSewer?: boolean;
    }
  | {
      type: 'BielCorrelationTriggered';
      correlation: BielCorrelationKind;
      x: number;
      z: number;
      toX?: number;
      toZ?: number;
      empowered?: boolean;
      inSewer?: boolean;
    }
  | {
      type: 'BielAxiomDetonated';
      x: number;
      z: number;
      radius: number;
      isEcho?: boolean;
      inSewer?: boolean;
    }
  | { type: 'FrancisGraniteBurst'; x: number; z: number; heal: number; inSewer?: boolean; playerId?: string }
  | { type: 'FrancisSeismicSlam'; x: number; z: number; yaw: number; reach: number; inSewer?: boolean; playerId?: string }
  | { type: 'FrancisMountainSkinShatter'; x: number; z: number; radius: number; inSewer?: boolean; playerId?: string }
  | { type: 'FrancisTectonicCrash'; x: number; z: number; radius: number; wallHit?: boolean; inSewer?: boolean; playerId?: string }
  | { type: 'FrancisColossusAwaken'; x: number; z: number; colossusX: number; colossusZ: number; inSewer?: boolean; playerId?: string }
  | { type: 'FrancisColossusPunch'; x: number; z: number; yaw: number; comboStep?: number; isQuake?: boolean; radius?: number; inSewer?: boolean; playerId?: string }
  | { type: 'FrancisColossusFortress'; x: number; z: number; radius: number; inSewer?: boolean; playerId?: string }
  | { type: 'FrancisColossusDash'; x: number; z: number; yaw: number; inSewer?: boolean; playerId?: string }
  | { type: 'FrancisColossusQuake'; x: number; z: number; radius: number; inSewer?: boolean; playerId?: string }
  | { type: 'FrancisColossusReturn'; fromX: number; fromZ: number; toX: number; toZ: number; exhausted?: boolean; inSewer?: boolean; playerId?: string }
  | { type: 'MartinsEmpoweredHit'; form: MartinsStrikeForm; x: number; z: number; yaw: number; heal: number; inSewer?: boolean; playerId?: string }
  | { type: 'MartinsCapoeiraStrike'; step: 1 | 2 | 3; x: number; z: number; yaw: number; radius: number; accelerated?: boolean; inSewer?: boolean; playerId?: string }
  | { type: 'MartinsGuardBlock'; x: number; z: number; yaw: number; inSewer?: boolean; playerId?: string }
  | { type: 'MartinsGuardCounter'; x: number; z: number; yaw: number; radius: number; inSewer?: boolean; playerId?: string }
  | { type: 'MartinsWorldStep'; fromX: number; fromZ: number; toX: number; toZ: number; yaw: number; waveRadius: number; rangeBuffed: boolean; inSewer?: boolean; playerId?: string }
  | { type: 'MartinsRodaStep'; step: number; kind: 'soco' | 'cotovelada' | 'joelhada' | 'chute' | 'final'; x: number; z: number; yaw: number; radius: number; empowered?: boolean; inSewer?: boolean; playerId?: string }
  | { type: 'MartinsRodaInterrupted'; x: number; z: number; inSewer?: boolean; playerId?: string }
  | { type: 'TaigaTransformed'; x: number; z: number; inSewer?: boolean; playerId?: string }
  | { type: 'TaigaIncandescentSlash'; step: 1 | 2; x: number; z: number; yaw: number; radius: number; doubleHitCount?: number; inSewer?: boolean; playerId?: string }
  | { type: 'TaigaGuardianBlast'; x: number; z: number; radius: number; storedEnergy: number; inSewer?: boolean; playerId?: string }
  | { type: 'TaigaFlameDash'; fromX: number; fromZ: number; toX: number; toZ: number; yaw: number; cdReduced?: boolean; inSewer?: boolean; playerId?: string }
  | { type: 'TaigaCelestialJudgement'; x: number; z: number; yaw: number; radius: number; inSewer?: boolean; playerId?: string }
  | { type: 'TaigaTigerClaw'; step: 1 | 2; x: number; z: number; yaw: number; radius: number; markedCount?: number; inSewer?: boolean; playerId?: string }
  | { type: 'TaigaHuntMarkProc'; x: number; z: number; heal: number; inSewer?: boolean; playerId?: string }
  | { type: 'TaigaRoarWindup'; x: number; z: number; duration: number; inSewer?: boolean; playerId?: string }
  | { type: 'TaigaRoarBlast'; x: number; z: number; radius: number; inSewer?: boolean; playerId?: string }
  | { type: 'TaigaHunterLeap'; fromX: number; fromZ: number; toX: number; toZ: number; yaw: number; radius: number; inSewer?: boolean; playerId?: string }
  | { type: 'TaigaHunterLeapImpact'; x: number; z: number; radius: number; hitMarked?: boolean; inSewer?: boolean; playerId?: string }
  | { type: 'TaigaLeapReset'; x: number; z: number; inSewer?: boolean; playerId?: string }
  | { type: 'TaigaPredatorStep'; kind: 'impact' | 'claw' | 'bite'; x: number; z: number; yaw: number; radius?: number; killed?: boolean; inSewer?: boolean; playerId?: string }
  | { type: 'SkillPurchased'; skill: BielSkillId; cost: number; playerId?: string }
  | { type: 'PlayerJoined'; name: string; platform: PlatformKind; character: CharacterId }
  | { type: 'PlayerLeft'; name: string };

export interface BossHudInfo {
  name: string;
  zone: ZoneId;
  hp: number;
  maxHp: number;
  phase?: 1 | 2;
  ascensionTier?: number;
}

export interface HudSnapshot {
  character: CharacterId;
  hp: number;
  maxHp: number;
  gold: number;
  carriedDrops: DropKind[];
  maxCarry: number;
  carryValue: number;
  zone: ZoneId;
  zone1BossDefeated: boolean;
  zone2BossDefeated: boolean;
  zone3BossDefeated: boolean;
  zone2Unlocked: boolean;
  zone2UnlockCost: number;
  zone3Unlocked: boolean;
  zone3UnlockCost: number;
  zone4Unlocked: boolean;
  zone4UnlockCost: number;
  activeBoss: BossHudInfo | null;
  nearAltar: boolean;
  nearCityAltar: boolean;
  nearBarrier: boolean;
  nearBarrier3: boolean;
  nearBarrier4: boolean;
  returnPoint: ReturnPoint;
  damage: number;
  fireRate: number;
  speed: number;
  returnCooldown: number;
  returnMaxCooldown: number;
  dashCooldown?: number;
  dashMaxCooldown?: number;
  activeBuffs?: ActiveBuff[];
  bielSkillCooldowns?: BielSkillCooldowns;
  bielSkillMaxCooldowns?: BielSkillCooldowns;
  bielSkillRecast?: BielSkillRecastState;
  unlockedSkills?: BielSkillId[];
  equippedSkills?: BielSkillId[];
  upgrades: Upgrades;
  totalKills: number;
  upgradeCosts: Record<UpgradeKind, number>;
  mode: GameMode;
  devInvincible?: boolean;
  devEnemiesPassive?: boolean;
  devBielAnim?: BielAnimationShowcaseId | null;
  devFrancisAnim?: FrancisAnimationShowcaseId | null;
  devCharacterForms?: CharacterFormMeta[];
  devCurrentFormId?: string;
  devTigerTailPhysics?: TigerTailPhysicsConfig;
  devSlimeSoftBodyConfig?: SlimeSoftBodyConfig;
  quests: QuestStateMap;
  nearNpc: NearbyNpcHudInfo | null;
  nearCityNpc?: NearbyCityNpcHudInfo | null;
  nearDoor?: NearbyDoorHudInfo | null;
  activeInterior?: ActiveInteriorHudInfo | null;
  nearSewerEntrance?: boolean;
  inSewer?: boolean;
  activeSewer?: ActiveSewerHudInfo | null;
  nearChest?: NearbyChestHudInfo | null;
  dayNight?: DayNightHudInfo;
  pvaDebug?: PvaDebugHudSummary;
  endgameUnlocked?: boolean;
  endgameBossTier?: number;
  comboStep?: number;
  francisGraniteStacks?: number;
  francisMountainSkinTimer?: number;
  francisMountainShield?: number;
  francisExhaustionTimer?: number;
  francisColossus?: FrancisColossusState | null;
  martinsCadenceStacks?: number;
  martinsCadenceTimer?: number;
  martinsLastStrikeForm?: MartinsStrikeForm;
  martinsStepReachBuffTimer?: number;
  martinsGuardTimer?: number;
  martinsGuardBlocked?: boolean;
  martinsGuardCounterTimer?: number;
  martinsCapoeiraStep?: number;
  martinsUltTimer?: number;
  martinsUltEmpowered?: boolean;
  taigaEssence?: number;
  taigaTigerForm?: boolean;
  taigaQRecastTimer?: number;
  taigaGuardTimer?: number;
  taigaGuardShield?: number;
  taigaGuardStoredEnergy?: number;
  taigaRoarWindupTimer?: number;
  taigaPredatorHasteTimer?: number;
  taigaPredatorExecActive?: boolean;
  roomCode?: string;
  connectedPlayers: Array<{
    id: string;
    name: string;
    platform: PlatformKind;
    character: CharacterId;
  }>;
}

export interface RoomSummary {
  code: string;
  players: number;
  platforms: PlatformKind[];
}

export interface CrossplayRoomStatePayload {
  roomCode: string;
  youId: string;
  players: Array<
    RemotePlayerState & {
      speed: number;
      damage: number;
      fireRate: number;
      maxCarry: number;
      returnCooldown: number;
      dashCooldown?: number;
      dashMaxCooldown?: number;
      comboStep?: number;
      activeBuffs?: ActiveBuff[];
      bielSkillCooldowns?: BielSkillCooldowns;
      bielSkillRecast?: BielSkillRecastState;
      unlockedSkills?: BielSkillId[];
      equippedSkills?: BielSkillId[];
      gold: number;
      carriedDrops: DropKind[];
      upgrades: Upgrades;
      totalKills: number;
      quests?: QuestStateMap;
      francisGraniteStacks?: number;
      francisMountainSkinTimer?: number;
      francisMountainShield?: number;
      francisExhaustionTimer?: number;
      francisColossus?: FrancisColossusState | null;
      martinsCadenceStacks?: number;
      martinsCadenceTimer?: number;
      martinsLastStrikeForm?: MartinsStrikeForm;
      martinsStepReachBuffTimer?: number;
      martinsGuardTimer?: number;
      martinsGuardBlocked?: boolean;
      martinsGuardCounterTimer?: number;
      martinsCapoeiraStep?: number;
      martinsUltTimer?: number;
      martinsUltEmpowered?: boolean;
      taigaEssence?: number;
      taigaTigerForm?: boolean;
      taigaGuardTimer?: number;
      taigaGuardShield?: number;
      taigaGuardStoredEnergy?: number;
      taigaQRecastTimer?: number;
      taigaRoarWindupTimer?: number;
      taigaPredatorHasteTimer?: number;
      taigaPredatorExecActive?: boolean;
      taigaLeapActive?: boolean;
    }
  >;
  orbs: ArcaneOrb[];
  enemies: EnemyState[];
  enemyTelegraphs?: EnemyTelegraph[];
  enemyProjectiles?: EnemyProjectile[];
  drops: GroundDrop[];
  chests?: ChestState[];
  bielPortals?: BielPortalPair[];
  bielAxiomZones?: BielAxiomZone[];
  taigaFireZones?: Array<{
    id: number;
    ownerId: string;
    x: number;
    z: number;
    radius: number;
    remaining: number;
    inSewer?: boolean;
  }>;
  zone1BossDefeated: boolean;
  zone2BossDefeated: boolean;
  zone3BossDefeated?: boolean;
  zone2Unlocked: boolean;
  zone3Unlocked: boolean;
  zone4Unlocked?: boolean;
  worldTimeOfDay?: number;
  isNight?: boolean;
  endgameBossTier?: number;
  events: GameEvent[];
}

export type SaveSlotId = 'slot_1' | 'slot_2' | 'slot_3' | 'autosave';

export interface GameSavePayload {
  slotId: SaveSlotId;
  slotName: string;
  character: CharacterId;
  zone: ZoneId;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  fireRate: number;
  maxCarry: number;
  gold: number;
  carriedDrops: DropKind[];
  upgrades: Upgrades;
  unlockedSkills?: BielSkillId[];
  equippedSkills?: BielSkillId[];
  zone1BossDefeated: boolean;
  zone2BossDefeated: boolean;
  zone3BossDefeated?: boolean;
  zone2Unlocked: boolean;
  zone3Unlocked?: boolean;
  zone4Unlocked?: boolean;
  returnPoint?: ReturnPoint;
  totalKills: number;
  totalGoldEarned: number;
  quests?: QuestStateMap;
}

export interface SavedGameSlot extends GameSavePayload {
  source: 'cloud' | 'local';
  updatedAtMs: number;
}

