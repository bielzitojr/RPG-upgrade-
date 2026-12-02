export type PvaSpeciesId =
  | 'human'
  | 'human_guard'
  | 'human_mage'
  | 'predator_wolf'
  | 'herbivore_rabbit'
  | 'nocturnal_owl'
  | 'nocturnal_specter'
  | 'arcane_golem';

export type PvaTemperament =
  | 'guardian'
  | 'merchant'
  | 'civilian'
  | 'scholar'
  | 'predator'
  | 'prey'
  | 'sentinel';

export type PvaCategory =
  | 'humanoid'
  | 'player'
  | 'npc'
  | 'creature'
  | 'animal'
  | 'predator'
  | 'prey'
  | 'structure'
  | 'object'
  | 'drop';

export type PvaDetectionLevel = 0 | 1 | 2 | 3 | 4;

export const PVA_DETECTION_LEVEL_LABELS: Record<PvaDetectionLevel, string> = {
  0: 'Não detectado',
  1: 'Presença detectada',
  2: 'Forma reconhecida',
  3: 'Identificação provável',
  4: 'Identificação confirmada',
};

export type PvaEmotionalState =
  | 'neutro'
  | 'curioso'
  | 'cauteloso'
  | 'alerta'
  | 'amedrontado'
  | 'amigavel'
  | 'hostil';

export type PvaBehaviorIntent =
  | 'routine'
  | 'observe'
  | 'investigate'
  | 'search_last_known'
  | 'assess_threat'
  | 'flee'
  | 'combat_alert'
  | 'greet'
  | 'alert_others';

export type PvaFieldZone = 'blind' | 'central' | 'peripheral';
export type PvaRangeTier = 'short' | 'medium' | 'long' | 'beyond';
export type PvaDayPhase = 'day' | 'dusk' | 'night' | 'storm';

export interface PvaVec3 {
  x: number;
  y: number;
  z: number;
}

export interface VisionConfig {
  shortRange: number;
  mediumRange: number;
  longRange: number;
  beyondRangeMax: number;
  centralVisionAngle: number;
  peripheralVisionAngle: number;
  verticalVisionAngle: number;
  perceptionUpdateInterval: number;
  identificationSpeed: number;
  attentionDuration: number;
  memoryDecayRate: number;
  minimumDetectionConfidence: number;
  minimumRecognitionConfidence: number;
}

export interface SpeciesVisionProfile {
  speciesId: PvaSpeciesId;
  label: string;
  visionOverrides: Partial<VisionConfig>;
  detailAcuity: number;
  motionSensitivity: number;
  peripheralMotionBonus: number;
  lowLightSensitivity: number;
  camouflagePiercing: number;
  intelligence: number;
  defaultTemperament: PvaTemperament;
  threatByCategory: Partial<Record<PvaCategory, number>>;
}

export interface PvaNpcVisualCondition {
  fatigue: number; // 0..1
  injury: number; // 0..1
  blinded: boolean;
  focusBonus: number; // -0.5..+0.5
  distractionLevel: number; // 0..1
}

export type PvaObstacle =
  | {
      id: string;
      kind: 'aabb';
      x: number;
      z: number;
      hx: number;
      hz: number;
      minY: number;
      maxY: number;
      opaque: boolean;
      transmission: number; // 0 = solid opaque, 0..1 = partial foliage/lattice
      label?: string;
    }
  | {
      id: string;
      kind: 'cylinder';
      x: number;
      z: number;
      r: number;
      minY: number;
      maxY: number;
      opaque: boolean;
      transmission: number;
      label?: string;
    };

export interface PvaLightSource {
  id: string;
  x: number;
  y: number;
  z: number;
  intensity: number; // e.g. 0.4..2.0
  radius: number;
  castOcclusion: boolean;
  active: boolean;
}

export interface PvaConcealmentZone {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  height: number;
  concealmentFactor: number; // 0..0.95
  smokeDensity: number; // 0..1
}

export interface PvaEnvironmentState {
  dayPhase: PvaDayPhase;
  ambientLight: number; // 0.03 (pitch night) .. 1.0 (bright noon)
  fogDensity: number; // 0..1
  rainIntensity: number; // 0..1
}

export interface PvaWorldObject {
  id: string;
  displayName: string;
  category: PvaCategory;
  speciesTag?: string;
  lookalikeGroup?: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  width: number;
  height: number;
  depth: number;
  luminosity: number; // 0..1.5 (glowing crystal, lantern, fireball, dark armor)
  contrast: number; // 0.1..1.5 (how distinct silhouette/color is vs background)
  camouflage: number; // 0..0.95
  isThreat?: boolean;
  isFriendly?: boolean;
  equipmentSummary?: string;
  familiarityGroup?: string;
}

export interface PvaSamplePointResult {
  label: 'head' | 'torso' | 'left_flank' | 'right_flank' | 'lower';
  x: number;
  y: number;
  z: number;
  visible: boolean;
  occludedById: string | null;
  transmission: number;
}

export interface PvaPerceivedEntity {
  entityId: string;
  visible: boolean;
  zone: PvaFieldZone;
  rangeTier: PvaRangeTier;
  distance: number;
  exposure: number; // 0..1
  effectiveLight: number; // 0..1.5
  apparentSize: number;
  motionSpeed: number;
  confidence: number; // 0..1
  detectionLevel: PvaDetectionLevel;
  perceivedCategory: PvaCategory | null;
  suspectedIdentity: string | null;
  confirmedIdentity: string | null;
  misidentifiedAs: string | null;
  equipmentPerceived: string | null;
  lastSeenPos: PvaVec3;
  samplePoints: PvaSamplePointResult[];
  horizAngleDeg: number;
  vertAngleDeg: number;
}

export interface PvaMemoryRecord {
  entityId: string;
  perceivedCategory: PvaCategory | null;
  probableIdentity: string | null;
  confirmedIdentity: string | null;
  lastKnownPosition: PvaVec3;
  lastObservedAt: number;
  estimatedVelocity: PvaVec3;
  confidence: number;
  emotionalState: PvaEmotionalState;
  estimatedThreat: number; // 0..1
  timeSinceLastSeen: number;
  importance: number; // 0.2..2.5
  everConfirmed: boolean;
  stillVisible: boolean;
}

export interface PvaAttentionState {
  targetId: string | null;
  targetPos: PvaVec3 | null;
  focusPriority: number;
  observationTime: number;
  vigilance: number; // 0..1
  distraction: number; // 0..1
  gazeTargetYaw: number;
  gazeTargetPitch: number;
  lastSwitchAt: number;
}

export interface PvaBehaviorDecision {
  intent: PvaBehaviorIntent;
  targetId: string | null;
  lookAtPos: PvaVec3 | null;
  moveToPos: PvaVec3 | null;
  emotionalState: PvaEmotionalState;
  alertShareRadius: number;
  reason: string;
}

export interface PvaAgentSpec {
  id: string;
  name: string;
  speciesId: PvaSpeciesId;
  temperament?: PvaTemperament;
  faction?: 'city' | 'quest' | 'wild' | 'enemy';
  x: number;
  y: number;
  z: number;
  bodyYaw: number;
  headYaw?: number;
  headPitch?: number;
  eyeYaw?: number;
  eyePitch?: number;
  eyeHeight?: number;
  eyeForwardOffset?: number;
  distractionAmount?: number;
  configOverrides?: Partial<VisionConfig>;
  condition?: Partial<PvaNpcVisualCondition>;
  familiarIds?: string[];
  /** Multiplicador opcional para alertas quando muito distante de quem observa o jogo */
  priorityBias?: number;
}

export interface PvaAgentSnapshot {
  id: string;
  name: string;
  speciesId: PvaSpeciesId;
  temperament: PvaTemperament;
  config: VisionConfig;
  eyeOrigin: PvaVec3;
  gazeYaw: number;
  gazePitch: number;
  gazeForward: PvaVec3;
  attention: PvaAttentionState;
  behavior: PvaBehaviorDecision;
  perceived: PvaPerceivedEntity[];
  memories: PvaMemoryRecord[];
}

export interface PvaDebugHudSummary {
  enabled: boolean;
  dayPhase: PvaDayPhase;
  ambientLight: number;
  fogDensity: number;
  rainIntensity: number;
  totalAgents: number;
  activeRaychecksLastStep: number;
  inspectedAgent: {
    id: string;
    name: string;
    speciesLabel: string;
    temperament: PvaTemperament;
    behaviorIntent: PvaBehaviorIntent;
    behaviorReason: string;
    emotionalState: PvaEmotionalState;
    vigilance: number;
    distraction: number;
    attentionTargetId: string | null;
    perceivedCount: number;
    memoryCount: number;
    topPerceived: Array<{
      entityId: string;
      label: string;
      level: PvaDetectionLevel;
      levelLabel: string;
      confidence: number;
      distance: number;
      zone: PvaFieldZone;
      exposure: number;
      effectiveLight: number;
      misidentifiedAs: string | null;
    }>;
    topMemories: Array<{
      entityId: string;
      identity: string;
      confidence: number;
      timeSinceLastSeen: number;
      emotionalState: PvaEmotionalState;
      lastKnownPos: PvaVec3;
    }>;
  } | null;
}
