import {
  getSpeciesProfile,
  resolveVisionConfig,
} from './pvaConfig';
import {
  DEFAULT_PVA_ENVIRONMENT,
  computeAtmosphericAndCamouflageFactor,
  computeEffectiveTargetLighting,
  computeLightPerceptionFactor,
} from './pvaEnvironment';
import {
  classifyRangeTier,
  computeEyeTransform,
  evaluateFieldOfView,
  sampleTargetVisibility,
  wrapAngleRad,
} from './pvaGeometry';
import {
  PvaAgentSnapshot,
  PvaAgentSpec,
  PvaAttentionState,
  PvaBehaviorDecision,
  PvaCategory,
  PvaConcealmentZone,
  PvaDetectionLevel,
  PvaEmotionalState,
  PvaEnvironmentState,
  PvaLightSource,
  PvaNpcVisualCondition,
  PvaMemoryRecord,
  PvaObstacle,
  PvaPerceivedEntity,
  PvaSamplePointResult,
  PvaTemperament,
  PvaVec3,
  PvaWorldObject,
  SpeciesVisionProfile,
  VisionConfig,
} from './pvaTypes';

const LOOKALIKE_CONFUSIONS: Record<string, string> = {
  traveler: 'Guarda ou Viajante encapuzado',
  guard: 'Soldado ou Aventureiro armado',
  mage: 'Feiticeiro ou Espectro encapuzado',
  wolf: 'Cão selvagem ou Lobo',
  rabbit: 'Pequeno roedor ou Lebre',
  slime: 'Massa gelatinosa ou Arbusto úmido',
  golem: 'Estátua antiga ou Golem',
  specter: 'Sombra errante ou Espectro',
};

interface CachedVisibility {
  timestamp: number;
  eyeX: number;
  eyeY: number;
  eyeZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  exposure: number;
  visibleCount: number;
  concealmentPenalty: number;
  samplePoints: PvaSamplePointResult[];
}

interface InternalAgent {
  spec: PvaAgentSpec;
  profile: SpeciesVisionProfile;
  config: VisionConfig;
  temperament: PvaTemperament;
  condition: PvaNpcVisualCondition;
  eyeOrigin: PvaVec3;
  gazeForward: PvaVec3;
  gazeYaw: number;
  gazePitch: number;
  perceived: Map<string, PvaPerceivedEntity>;
  memories: Map<string, PvaMemoryRecord>;
  attention: PvaAttentionState;
  behavior: PvaBehaviorDecision;
  visCache: Map<string, CachedVisibility>;
  lastVelocityByEntity: Map<string, PvaVec3>;
  sinceLastSense: number;
  staggerOffset: number;
  familiarSet: Set<string>;
}

const GRID_CELL_SIZE = 24;

function cellKey(cx: number, cz: number): number {
  // Cantor-like packed key seguro para coordenadas [-2000, 2000]
  return ((cx + 512) << 12) ^ (cz + 512);
}

class SpatialIndex<T> {
  private cells = new Map<number, T[]>();

  clear(): void {
    this.cells.clear();
  }

  insertPoint(x: number, z: number, radius: number, item: T): void {
    const minCx = Math.floor((x - radius) / GRID_CELL_SIZE);
    const maxCx = Math.floor((x + radius) / GRID_CELL_SIZE);
    const minCz = Math.floor((z - radius) / GRID_CELL_SIZE);
    const maxCz = Math.floor((z + radius) / GRID_CELL_SIZE);
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const k = cellKey(cx, cz);
        let bucket = this.cells.get(k);
        if (!bucket) {
          bucket = [];
          this.cells.set(k, bucket);
        }
        bucket.push(item);
      }
    }
  }

  queryBox(
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    out: T[],
    seen: Set<T>,
  ): T[] {
    out.length = 0;
    seen.clear();
    const minCx = Math.floor(minX / GRID_CELL_SIZE);
    const maxCx = Math.floor(maxX / GRID_CELL_SIZE);
    const minCz = Math.floor(minZ / GRID_CELL_SIZE);
    const maxCz = Math.floor(maxZ / GRID_CELL_SIZE);
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const bucket = this.cells.get(cellKey(cx, cz));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const item = bucket[i];
          if (!seen.has(item)) {
            seen.add(item);
            out.push(item);
          }
        }
      }
    }
    return out;
  }
}

export interface PvaStepOptions {
  focalX?: number;
  focalZ?: number;
  forceAllAgents?: boolean;
  maxRayChecks?: number;
}

export interface PvaStepStats {
  elapsedTime: number;
  agentsUpdated: number;
  rayChecksPerformed: number;
}

export function confidenceToDetectionLevel(
  confidence: number,
  config: VisionConfig,
): PvaDetectionLevel {
  if (confidence < config.minimumDetectionConfidence) return 0;
  if (confidence < Math.max(0.32, config.minimumRecognitionConfidence * 0.76)) {
    return 1;
  }
  if (confidence < Math.max(0.6, config.minimumRecognitionConfidence + 0.16)) {
    return 2;
  }
  if (confidence < 0.84) return 3;
  return 4;
}

export class PvaEngine {
  private agents = new Map<string, InternalAgent>();
  private agentOrder: string[] = [];
  private objects = new Map<string, PvaWorldObject>();
  private objectList: PvaWorldObject[] = [];
  private obstacles: PvaObstacle[] = [];
  private lights: PvaLightSource[] = [];
  private concealmentZones: PvaConcealmentZone[] = [];
  private environment: PvaEnvironmentState = { ...DEFAULT_PVA_ENVIRONMENT };

  private obstacleGrid = new SpatialIndex<PvaObstacle>();
  private objectGrid = new SpatialIndex<PvaWorldObject>();
  private scratchObstacles: PvaObstacle[] = [];
  private scratchObstacleSet = new Set<PvaObstacle>();
  private scratchObjects: PvaWorldObject[] = [];
  private scratchObjectSet = new Set<PvaWorldObject>();
  private scratchSamples: PvaSamplePointResult[] = [];
  private scratchSeenIds = new Set<string>();

  private elapsed = 0;
  private roundRobinCursor = 0;
  private lastStepStats: PvaStepStats = {
    elapsedTime: 0,
    agentsUpdated: 0,
    rayChecksPerformed: 0,
  };

  public setEnvironment(env: Partial<PvaEnvironmentState>): void {
    this.environment = { ...this.environment, ...env };
  }

  public getEnvironment(): PvaEnvironmentState {
    return { ...this.environment };
  }

  public setObstacles(obstacles: PvaObstacle[]): void {
    this.obstacles = obstacles;
    this.obstacleGrid.clear();
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      const rad = obs.kind === 'aabb' ? Math.max(obs.hx, obs.hz) : obs.r;
      this.obstacleGrid.insertPoint(obs.x, obs.z, rad, obs);
    }
    // Invalida cache visual quando geometria do cenário muda
    this.agents.forEach((a) => a.visCache.clear());
  }

  public setLights(lights: PvaLightSource[]): void {
    this.lights = lights;
  }

  public setConcealmentZones(zones: PvaConcealmentZone[]): void {
    this.concealmentZones = zones;
  }

  public upsertObject(obj: PvaWorldObject): void {
    const existing = this.objects.get(obj.id);
    if (existing) {
      Object.assign(existing, obj);
    } else {
      const clone = { ...obj };
      this.objects.set(obj.id, clone);
      this.objectList.push(clone);
    }
  }

  public removeObject(id: string): void {
    if (!this.objects.delete(id)) return;
    this.objectList = this.objectList.filter((o) => o.id !== id);
  }

  public syncObjects(objects: PvaWorldObject[]): void {
    const incomingIds = new Set<string>();
    for (let i = 0; i < objects.length; i++) {
      incomingIds.add(objects[i].id);
      this.upsertObject(objects[i]);
    }
    for (let i = this.objectList.length - 1; i >= 0; i--) {
      const id = this.objectList[i].id;
      if (!incomingIds.has(id)) {
        this.objects.delete(id);
        this.objectList.splice(i, 1);
      }
    }
  }

  public registerAgent(spec: PvaAgentSpec): void {
    const existing = this.agents.get(spec.id);
    if (existing) {
      this.updateAgentTransform(spec);
      return;
    }

    const profile = getSpeciesProfile(spec.speciesId);
    const config = resolveVisionConfig(spec.speciesId, spec.configOverrides);
    const temperament = spec.temperament ?? profile.defaultTemperament;
    const condition: PvaNpcVisualCondition = {
      fatigue: spec.condition?.fatigue ?? 0,
      injury: spec.condition?.injury ?? 0,
      blinded: spec.condition?.blinded ?? false,
      focusBonus: spec.condition?.focusBonus ?? 0,
      distractionLevel:
        spec.condition?.distractionLevel ?? spec.distractionAmount ?? 0,
    };

    const eyeOrigin: PvaVec3 = { x: spec.x, y: spec.y + 1.5, z: spec.z };
    const gazeForward: PvaVec3 = { x: 0, y: 0, z: 1 };
    const { gazeYaw, gazePitch } = computeEyeTransform(
      spec,
      eyeOrigin,
      gazeForward,
    );

    const staggerIndex = this.agentOrder.length;
    const internal: InternalAgent = {
      spec: { ...spec },
      profile,
      config,
      temperament,
      condition,
      eyeOrigin,
      gazeForward,
      gazeYaw,
      gazePitch,
      perceived: new Map(),
      memories: new Map(),
      attention: {
        targetId: null,
        targetPos: null,
        focusPriority: 0,
        observationTime: 0,
        vigilance: temperament === 'guardian' || temperament === 'sentinel' ? 0.72 : 0.45,
        distraction: condition.distractionLevel,
        gazeTargetYaw: spec.bodyYaw,
        gazeTargetPitch: 0,
        lastSwitchAt: 0,
      },
      behavior: {
        intent: 'routine',
        targetId: null,
        lookAtPos: null,
        moveToPos: null,
        emotionalState: 'neutro',
        alertShareRadius: 0,
        reason: 'Rotina padrão',
      },
      visCache: new Map(),
      lastVelocityByEntity: new Map(),
      sinceLastSense: ((staggerIndex % 5) / 5) * config.perceptionUpdateInterval,
      staggerOffset: (staggerIndex % 7) * 0.015,
      familiarSet: new Set(spec.familiarIds ?? []),
    };

    this.agents.set(spec.id, internal);
    this.agentOrder.push(spec.id);
  }

  public updateAgentTransform(patch: Partial<PvaAgentSpec> & { id: string }): void {
    const agent = this.agents.get(patch.id);
    if (!agent) return;

    Object.assign(agent.spec, patch);
    if (patch.speciesId && patch.speciesId !== agent.profile.speciesId) {
      agent.profile = getSpeciesProfile(patch.speciesId);
      agent.config = resolveVisionConfig(patch.speciesId, agent.spec.configOverrides);
    } else if (patch.configOverrides) {
      agent.config = resolveVisionConfig(agent.spec.speciesId, patch.configOverrides);
    }
    if (patch.temperament) {
      agent.temperament = patch.temperament;
    }
    if (patch.distractionAmount !== undefined) {
      agent.condition.distractionLevel = patch.distractionAmount;
      agent.attention.distraction = patch.distractionAmount;
    }
    if (patch.condition) {
      Object.assign(agent.condition, patch.condition);
      agent.attention.distraction = agent.condition.distractionLevel;
    }
    if (patch.familiarIds) {
      agent.familiarSet = new Set(patch.familiarIds);
    }

    const { gazeYaw, gazePitch } = computeEyeTransform(
      agent.spec,
      agent.eyeOrigin,
      agent.gazeForward,
    );
    agent.gazeYaw = gazeYaw;
    agent.gazePitch = gazePitch;
  }

  public unregisterAgent(id: string): void {
    if (!this.agents.delete(id)) return;
    this.agentOrder = this.agentOrder.filter((aid) => aid !== id);
  }

  public getAgentCount(): number {
    return this.agentOrder.length;
  }

  public getStepStats(): PvaStepStats {
    return { ...this.lastStepStats };
  }

  /**
   * Transmite um alerta vocal localizado (sem telepatia global).
   * Agentes fora do alcance auditivo não recebem nenhuma informação.
   */
  public triggerVocalAlert(
    sourceAgentId: string,
    targetEntityId: string,
    hearingRadius: number,
  ): number {
    const source = this.agents.get(sourceAgentId);
    if (!source) return 0;
    const sourceMem = source.memories.get(targetEntityId);
    if (!sourceMem || sourceMem.confidence < 0.35) return 0;

    let alertedCount = 0;
    const rSq = hearingRadius * hearingRadius;
    for (let i = 0; i < this.agentOrder.length; i++) {
      const id = this.agentOrder[i];
      if (id === sourceAgentId) continue;
      const listener = this.agents.get(id);
      if (!listener) continue;
      if (
        listener.spec.faction &&
        source.spec.faction &&
        listener.spec.faction !== source.spec.faction
      ) {
        continue;
      }

      const dx = listener.spec.x - source.spec.x;
      const dz = listener.spec.z - source.spec.z;
      if (dx * dx + dz * dz > rSq) continue;

      // Ouvinte recebe apenas uma pista direcional inicial — ainda precisa olhar e confirmar com os próprios olhos
      const existing = listener.memories.get(targetEntityId);
      if (!existing || existing.confidence < 0.28) {
        listener.memories.set(targetEntityId, {
          entityId: targetEntityId,
          perceivedCategory: sourceMem.perceivedCategory,
          probableIdentity: null,
          confirmedIdentity: null,
          lastKnownPosition: { ...sourceMem.lastKnownPosition },
          lastObservedAt: this.elapsed,
          estimatedVelocity: { x: 0, y: 0, z: 0 },
          confidence: 0.24,
          emotionalState: 'alerta',
          estimatedThreat: Math.max(0.45, sourceMem.estimatedThreat * 0.8),
          timeSinceLastSeen: 0,
          importance: 1.25,
          everConfirmed: false,
          stillVisible: false,
        });
      }
      listener.attention.vigilance = Math.min(1, listener.attention.vigilance + 0.35);
      listener.attention.gazeTargetYaw = Math.atan2(
        sourceMem.lastKnownPosition.x - listener.spec.x,
        sourceMem.lastKnownPosition.z - listener.spec.z,
      );
      alertedCount++;
    }
    return alertedCount;
  }

  public step(dt: number, options?: PvaStepOptions): PvaStepStats {
    const safeDt = Math.min(0.25, Math.max(0.001, dt));
    this.elapsed += safeDt;

    // Reconstrói grade espacial dos objetos móveis
    this.objectGrid.clear();
    for (let i = 0; i < this.objectList.length; i++) {
      const obj = this.objectList[i];
      const rad = Math.max(obj.width, obj.depth) * 0.5 + 0.5;
      this.objectGrid.insertPoint(obj.x, obj.z, rad, obj);
    }

    const maxRayChecks = options?.maxRayChecks ?? 560;
    const forceAll = options?.forceAllAgents ?? false;
    const focalX = options?.focalX;
    const focalZ = options?.focalZ;

    let rayChecks = 0;
    let agentsUpdated = 0;
    const n = this.agentOrder.length;
    if (n === 0) {
      this.lastStepStats = {
        elapsedTime: this.elapsed,
        agentsUpdated: 0,
        rayChecksPerformed: 0,
      };
      return { ...this.lastStepStats };
    }

    for (let stepIdx = 0; stepIdx < n; stepIdx++) {
      const idx = (this.roundRobinCursor + stepIdx) % n;
      const agent = this.agents.get(this.agentOrder[idx]);
      if (!agent) continue;

      agent.sinceLastSense += safeDt;

      // Frequência adaptativa conforme distância até o foco do jogador/cena
      let distFactor = 1.0;
      if (focalX !== undefined && focalZ !== undefined) {
        const fd = Math.hypot(agent.spec.x - focalX, agent.spec.z - focalZ);
        if (fd > 95) distFactor = 2.8;
        else if (fd > 45) distFactor = 1.8;
      }

      const targetInterval = agent.config.perceptionUpdateInterval * distFactor;
      const shouldSense =
        forceAll ||
        (agent.sinceLastSense >= targetInterval && rayChecks < maxRayChecks);

      if (shouldSense) {
        const senseDt = agent.sinceLastSense;
        agent.sinceLastSense = 0;
        rayChecks += this.evaluateAgentPerception(agent, senseDt);
        agentsUpdated++;
      } else {
        // Mesmo nos quadros pulados, a memória continua decaindo suavemente no tempo
        this.decayAgentMemoriesOnly(agent, safeDt);
      }

      if (!forceAll && rayChecks >= maxRayChecks && stepIdx + 1 < n) {
        this.roundRobinCursor = (idx + 1) % n;
        // Atualiza o restante apenas com decaimento de memória
        for (let rest = stepIdx + 1; rest < n; rest++) {
          const restIdx = (this.roundRobinCursor + rest - (stepIdx + 1)) % n;
          const restAgent = this.agents.get(this.agentOrder[restIdx]);
          if (restAgent) {
            restAgent.sinceLastSense += safeDt;
            this.decayAgentMemoriesOnly(restAgent, safeDt);
          }
        }
        break;
      }
    }

    if (rayChecks < maxRayChecks) {
      this.roundRobinCursor = (this.roundRobinCursor + 1) % n;
    }

    this.lastStepStats = {
      elapsedTime: this.elapsed,
      agentsUpdated,
      rayChecksPerformed: rayChecks,
    };
    return { ...this.lastStepStats };
  }

  private decayAgentMemoriesOnly(agent: InternalAgent, dt: number): void {
    const baseDecay = agent.config.memoryDecayRate;
    for (const [id, mem] of agent.memories) {
      if (mem.stillVisible) continue;
      mem.timeSinceLastSeen += dt;
      const rate = baseDecay / Math.max(0.35, mem.importance);
      mem.confidence = Math.max(0, mem.confidence - rate * dt);
      if (mem.confidence <= 0.01 && mem.timeSinceLastSeen > 18) {
        agent.memories.delete(id);
        agent.perceived.delete(id);
      }
    }
  }

  private evaluateAgentPerception(agent: InternalAgent, dt: number): number {
    const { spec, profile, config, condition } = agent;
    const { gazeYaw, gazePitch } = computeEyeTransform(
      spec,
      agent.eyeOrigin,
      agent.gazeForward,
    );
    agent.gazeYaw = gazeYaw;
    agent.gazePitch = gazePitch;

    if (condition.blinded) {
      agent.perceived.clear();
      this.decayAgentMemoriesOnly(agent, dt);
      this.updateAttentionAndBehavior(agent, dt);
      return 0;
    }

    const queryRadius = config.beyondRangeMax;
    const candidates = this.objectGrid.queryBox(
      spec.x - queryRadius,
      spec.x + queryRadius,
      spec.z - queryRadius,
      spec.z + queryRadius,
      this.scratchObjects,
      this.scratchObjectSet,
    );

    let rayChecks = 0;
    const seenThisCycle = this.scratchSeenIds;
    seenThisCycle.clear();

    for (let i = 0; i < candidates.length; i++) {
      const target = candidates[i];
      if (target.id === spec.id) continue;

      const targetCenter: PvaVec3 = {
        x: target.x,
        y: target.y + target.height * 0.54,
        z: target.z,
      };
      const targetRadius = Math.max(target.width, target.depth) * 0.5;
      const approxDist = Math.hypot(
        targetCenter.x - agent.eyeOrigin.x,
        targetCenter.y - agent.eyeOrigin.y,
        targetCenter.z - agent.eyeOrigin.z,
      );
      if (approxDist > config.beyondRangeMax) continue;

      const angularHalfRad = Math.atan2(targetRadius, Math.max(0.6, approxDist));
      const fov = evaluateFieldOfView(
        agent.eyeOrigin,
        gazeYaw,
        gazePitch,
        targetCenter,
        config,
        (angularHalfRad * 180) / Math.PI,
      );

      if (fov.zone === 'blind') {
        continue;
      }

      // Avaliação rápida de alcance para objetos além do longo alcance (>150m):
      // só passam objetos muito grandes, muito contrastantes ou muito luminosos
      const rangeTier = classifyRangeTier(fov.distance, config);
      const apparentArea =
        (target.width * target.height) /
        Math.max(1, fov.distance * fov.distance * 0.04);
      const salience =
        Math.min(1.6, apparentArea * 0.85) +
        target.luminosity * 0.72 +
        Math.max(0, target.contrast - 0.85) * 0.4;

      if (rangeTier === 'beyond' && salience < 0.72) {
        continue;
      }

      // Busca obstáculos próximos à linha entre olhos e alvo
      const minX = Math.min(agent.eyeOrigin.x, target.x) - 2;
      const maxX = Math.max(agent.eyeOrigin.x, target.x) + 2;
      const minZ = Math.min(agent.eyeOrigin.z, target.z) - 2;
      const maxZ = Math.max(agent.eyeOrigin.z, target.z) + 2;
      const localObstacles = this.obstacleGrid.queryBox(
        minX,
        maxX,
        minZ,
        maxZ,
        this.scratchObstacles,
        this.scratchObstacleSet,
      );

      // Verifica cache de visibilidade curto para evitar raycasts redundantes se nada se moveu
      const cached = agent.visCache.get(target.id);
      let exposure = 0;
      let samplePoints: PvaSamplePointResult[];

      const cacheValid =
        cached &&
        this.elapsed - cached.timestamp < 0.11 &&
        Math.hypot(
          agent.eyeOrigin.x - cached.eyeX,
          agent.eyeOrigin.y - cached.eyeY,
          agent.eyeOrigin.z - cached.eyeZ,
        ) < 0.25 &&
        Math.hypot(
          target.x - cached.targetX,
          target.y - cached.targetY,
          target.z - cached.targetZ,
        ) < 0.25;

      if (cacheValid && cached) {
        exposure = cached.exposure;
        samplePoints = cached.samplePoints;
      } else {
        const sampled = sampleTargetVisibility(
          agent.eyeOrigin,
          target,
          localObstacles,
          this.concealmentZones,
          this.scratchSamples,
        );
        rayChecks += 5;
        exposure = sampled.exposure;
        samplePoints = new Array<PvaSamplePointResult>(sampled.samplePoints.length);
        for (let spIdx = 0; spIdx < sampled.samplePoints.length; spIdx++) {
          const sp = sampled.samplePoints[spIdx];
          samplePoints[spIdx] = { ...sp };
        }
        agent.visCache.set(target.id, {
          timestamp: this.elapsed,
          eyeX: agent.eyeOrigin.x,
          eyeY: agent.eyeOrigin.y,
          eyeZ: agent.eyeOrigin.z,
          targetX: target.x,
          targetY: target.y,
          targetZ: target.z,
          exposure,
          visibleCount: sampled.visibleCount,
          concealmentPenalty: sampled.concealmentPenalty,
          samplePoints,
        });
      }

      if (exposure <= 0.02) {
        continue;
      }

      // Iluminação real incidindo sobre o alvo (com sombras de obstáculos)
      const effectiveLight = computeEffectiveTargetLighting(
        target,
        this.environment,
        this.lights,
        localObstacles,
      );
      const lightFactor = computeLightPerceptionFactor(
        effectiveLight,
        profile,
        target.luminosity,
      );
      const atmCamoFactor = computeAtmosphericAndCamouflageFactor(
        fov.distance,
        this.environment,
        target,
        profile,
        this.concealmentZones,
      );

      const motionSpeed = Math.hypot(target.vx, target.vy, target.vz);
      const prevVel = agent.lastVelocityByEntity.get(target.id);
      const accelMag = prevVel
        ? Math.hypot(
            target.vx - prevVel.x,
            target.vy - prevVel.y,
            target.vz - prevVel.z,
          )
        : 0;
      agent.lastVelocityByEntity.set(target.id, {
        x: target.vx,
        y: target.vy,
        z: target.vz,
      });

      const motionBonus =
        Math.min(0.45, motionSpeed * 0.08 * profile.motionSensitivity) +
        Math.min(0.25, accelMag * 0.05);

      // Curva de alcance contínuo (3 faixas + extensão para objetos grandes/luminosos)
      let rangeScore = 0;
      if (fov.distance <= config.shortRange) {
        rangeScore = 1.0;
      } else if (fov.distance <= config.mediumRange) {
        const t =
          (fov.distance - config.shortRange) /
          Math.max(1, config.mediumRange - config.shortRange);
        rangeScore = 0.88 - t * 0.36; // 0.88 -> 0.52
      } else if (fov.distance <= config.longRange) {
        const t =
          (fov.distance - config.mediumRange) /
          Math.max(1, config.longRange - config.mediumRange);
        rangeScore = 0.5 - t * 0.32; // 0.50 -> 0.18
      } else {
        const t =
          (fov.distance - config.longRange) /
          Math.max(1, config.beyondRangeMax - config.longRange);
        rangeScore = Math.max(0.02, (salience - 0.55) * 0.42 * (1 - t * 0.7));
      }

      const apparentSizeFactor = Math.max(
        0.55,
        Math.min(
          1.35,
          0.72 + Math.sqrt(target.width * target.height) * 0.25 - fov.distance * 0.0025,
        ),
      );
      const exposureFactor = 0.28 + 0.72 * Math.pow(exposure, 0.7);
      const familiarityBonus =
        agent.familiarSet.has(target.id) ||
        (target.familiarityGroup && agent.familiarSet.has(target.familiarityGroup))
          ? 0.16
          : 0;

      const conditionFactor = Math.max(
        0.25,
        1 -
          condition.fatigue * 0.35 -
          condition.injury * 0.3 -
          condition.distractionLevel * 0.42 +
          condition.focusBonus,
      );

      let targetConfidence: number;
      if (fov.zone === 'central') {
        targetConfidence =
          rangeScore *
          exposureFactor *
          lightFactor *
          atmCamoFactor *
          apparentSizeFactor *
          (0.84 + profile.detailAcuity * 0.16) *
          conditionFactor +
          motionBonus * 0.3 +
          familiarityBonus;
      } else {
        // Visão periférica: baixa capacidade de detalhamento, alta sensibilidade a movimento/luz
        const periphMotion =
          motionSpeed > 0.25
            ? Math.min(
                0.38,
                profile.peripheralMotionBonus *
                  Math.min(1.4, motionSpeed * 0.4) *
                  profile.motionSensitivity,
              )
            : 0;
        const periphLight = target.luminosity * 0.24;
        const basePeriph =
          rangeScore *
          exposureFactor *
          lightFactor *
          atmCamoFactor *
          0.44 *
          conditionFactor;
        targetConfidence = Math.min(0.46, basePeriph + periphMotion + periphLight);
      }

      targetConfidence = Math.max(0, Math.min(1, targetConfidence));

      const prevEntity = agent.perceived.get(target.id);
      const prevConf =
        prevEntity?.confidence ?? agent.memories.get(target.id)?.confidence ?? 0;

      // Velocidade de reconhecimento progressivo
      const isFocused = agent.attention.targetId === target.id;
      const focusMultiplier = isFocused ? 1.38 : 1.0;
      const speedRate =
        config.identificationSpeed *
        profile.intelligence *
        focusMultiplier *
        (0.55 + 0.45 * lightFactor) *
        (fov.zone === 'central' ? 2.4 : 1.85);

      let nextConf: number;
      if (targetConfidence >= prevConf) {
        const blend = 1 - Math.exp(-speedRate * dt);
        nextConf = prevConf + (targetConfidence - prevConf) * blend;
      } else {
        // Se o alvo ainda está visível mas com visibilidade pior, cai mais devagar
        const slowDrop = 1 - Math.exp(-0.85 * dt);
        nextConf = prevConf + (targetConfidence - prevConf) * slowDrop;
      }

      // Garante que movimento brusco na periferia ou curta distância gere resposta perceptível sem ser instantânea a longa distância
      if (targetConfidence < config.minimumDetectionConfidence && nextConf < config.minimumDetectionConfidence) {
        continue;
      }

      seenThisCycle.add(target.id);
      const level = confidenceToDetectionLevel(nextConf, config);

      // Interpretação progressiva com possibilidade de erro em condições ruins (Nível 2–3)
      const visibilityQuality = lightFactor * atmCamoFactor * exposureFactor;
      let perceivedCategory: PvaCategory | null = null;
      let suspectedIdentity: string | null = null;
      let confirmedIdentity: string | null = null;
      let misidentifiedAs: string | null = null;
      let equipmentPerceived: string | null = null;

      if (level >= 2) {
        perceivedCategory = target.category;
      }
      if (level === 3) {
        if (
          visibilityQuality < 0.62 &&
          target.lookalikeGroup &&
          LOOKALIKE_CONFUSIONS[target.lookalikeGroup]
        ) {
          misidentifiedAs = LOOKALIKE_CONFUSIONS[target.lookalikeGroup];
          suspectedIdentity = misidentifiedAs;
        } else {
          suspectedIdentity = `${target.displayName} (provável)`;
        }
      }
      if (level >= 4) {
        confirmedIdentity = target.displayName;
        suspectedIdentity = target.displayName;
        misidentifiedAs = null;
        equipmentPerceived = target.equipmentSummary ?? null;
      }

      const perceivedEntry: PvaPerceivedEntity = {
        entityId: target.id,
        visible: true,
        zone: fov.zone,
        rangeTier,
        distance: fov.distance,
        exposure,
        effectiveLight,
        apparentSize: apparentArea,
        motionSpeed,
        confidence: nextConf,
        detectionLevel: level,
        perceivedCategory,
        suspectedIdentity,
        confirmedIdentity,
        misidentifiedAs,
        equipmentPerceived,
        lastSeenPos: { x: target.x, y: target.y, z: target.z },
        samplePoints,
        horizAngleDeg: fov.horizAngleDeg,
        vertAngleDeg: fov.vertAngleDeg,
      };
      agent.perceived.set(target.id, perceivedEntry);

      // Atualiza memória visual deste NPC
      const emotionalState = this.evaluateEmotion(agent, target, level, nextConf);
      const threatEst = this.estimateThreat(agent, target, level);
      const importance = Math.max(
        0.5,
        (level >= 4 ? 1.45 : level >= 2 ? 1.05 : 0.7) +
          threatEst * 0.9 +
          (agent.familiarSet.has(target.id) ? 0.35 : 0),
      );

      const prevMem = agent.memories.get(target.id);
      agent.memories.set(target.id, {
        entityId: target.id,
        perceivedCategory: perceivedCategory ?? prevMem?.perceivedCategory ?? null,
        probableIdentity: suspectedIdentity ?? prevMem?.probableIdentity ?? null,
        confirmedIdentity:
          confirmedIdentity ??
          (level >= 3 && prevMem?.everConfirmed ? prevMem.confirmedIdentity : null),
        lastKnownPosition: { x: target.x, y: target.y, z: target.z },
        lastObservedAt: this.elapsed,
        estimatedVelocity: { x: target.vx, y: target.vy, z: target.vz },
        confidence: nextConf,
        emotionalState,
        estimatedThreat: threatEst,
        timeSinceLastSeen: 0,
        importance,
        everConfirmed: level >= 4 || Boolean(prevMem?.everConfirmed),
        stillVisible: true,
      });
    }

    // Decaimento gradual para entidades que saíram do campo de visão ou ficaram ocultas atrás de obstáculos
    for (const [id, prev] of agent.perceived) {
      if (seenThisCycle.has(id)) continue;
      const mem = agent.memories.get(id);
      const decayRate =
        config.memoryDecayRate / Math.max(0.35, mem?.importance ?? 1);
      const nextConf = Math.max(0, prev.confidence - decayRate * dt);
      prev.visible = false;
      prev.exposure = 0;
      prev.confidence = nextConf;
      prev.detectionLevel = confidenceToDetectionLevel(nextConf, config);

      if (mem) {
        mem.stillVisible = false;
        mem.timeSinceLastSeen += dt;
        mem.confidence = nextConf;
      }

      if (nextConf <= 0.01 && (mem?.timeSinceLastSeen ?? 99) > 18) {
        agent.perceived.delete(id);
        agent.memories.delete(id);
      }
    }

    this.updateAttentionAndBehavior(agent, dt);
    return rayChecks;
  }

  private evaluateEmotion(
    agent: InternalAgent,
    target: PvaWorldObject,
    level: PvaDetectionLevel,
    confidence: number,
  ): PvaEmotionalState {
    const threat = this.estimateThreat(agent, target, level);
    if (agent.temperament === 'prey') {
      if (threat >= 0.45 && level >= 1) {
        return level >= 2 ? 'amedrontado' : 'alerta';
      }
      return 'cauteloso';
    }
    if (agent.temperament === 'predator' || agent.temperament === 'sentinel') {
      if (threat >= 0.55 && level >= 2) return 'hostil';
      if (level >= 1) return 'alerta';
      return 'neutro';
    }
    if (threat >= 0.65) {
      return level >= 2 ? 'alerta' : 'cauteloso';
    }
    if (
      level >= 3 &&
      (target.isFriendly ||
        agent.familiarSet.has(target.id) ||
        target.category === 'player')
    ) {
      return confidence >= 0.78 ? 'amigavel' : 'neutro';
    }
    if (level === 1) return 'curioso';
    return 'neutro';
  }

  private estimateThreat(
    agent: InternalAgent,
    target: PvaWorldObject,
    level: PvaDetectionLevel,
  ): number {
    if (level === 0) return 0;
    const baseCategoryThreat = agent.profile.threatByCategory[target.category] ?? 0.1;
    let threat = baseCategoryThreat;
    if (level >= 2 && target.isThreat) {
      threat = Math.max(threat, 0.85);
    }
    if (target.isFriendly && level >= 3) {
      threat = Math.min(threat, 0.05);
    }
    if (agent.familiarSet.has(target.id) && level >= 4) {
      threat = Math.min(threat, 0.05);
    }
    return Math.max(0, Math.min(1, threat));
  }

  private updateAttentionAndBehavior(agent: InternalAgent, dt: number): void {
    const { attention, spec, config, temperament } = agent;
    let bestId: string | null = null;
    let bestScore = -1;
    let bestPos: PvaVec3 | null = null;

    // 1. Seleciona estímulo visual prioritário entre entidades atualmente percebidas
    for (const [id, perc] of agent.perceived) {
      if (!perc.visible || perc.detectionLevel === 0) continue;
      const mem = agent.memories.get(id);
      const threat = mem?.estimatedThreat ?? 0;
      const motionScore = Math.min(1.6, perc.motionSpeed * 0.35);
      const proximityScore = Math.max(0, 1.3 - perc.distance * 0.02);
      const familiarScore = agent.familiarSet.has(id) ? 0.35 : 0;
      const periphAlertBonus = perc.zone === 'peripheral' && motionScore > 0.25 ? 0.55 : 0;
      const currentSticky = attention.targetId === id ? 0.28 : 0;

      const score =
        threat * 2.1 +
        motionScore * agent.profile.motionSensitivity +
        proximityScore +
        familiarScore +
        periphAlertBonus +
        currentSticky -
        agent.condition.distractionLevel * 0.35;

      if (score > bestScore) {
        bestScore = score;
        bestId = id;
        bestPos = perc.lastSeenPos;
      }
    }

    // 2. Se nenhum estímulo visível está ativo, verifica memória recente importante (ex.: ameaça que sumiu atrás de muro)
    let bestMemory: PvaMemoryRecord | null = null;
    if (!bestId) {
      let bestMemScore = 0;
      for (const mem of agent.memories.values()) {
        if (mem.confidence < config.minimumDetectionConfidence) continue;
        if (mem.timeSinceLastSeen > config.attentionDuration * 2.4) continue;
        const mScore =
          mem.confidence * (0.6 + mem.estimatedThreat * 1.4) -
          mem.timeSinceLastSeen * 0.06;
        if (mScore > bestMemScore) {
          bestMemScore = mScore;
          bestMemory = mem;
        }
      }
    }

    if (bestId && bestPos) {
      if (attention.targetId === bestId) {
        attention.observationTime += dt;
      } else {
        attention.targetId = bestId;
        attention.observationTime = 0;
        attention.lastSwitchAt = this.elapsed;
      }
      attention.targetPos = { ...bestPos };
      attention.focusPriority = bestScore;
      attention.vigilance = Math.min(
        1,
        attention.vigilance + dt * (bestScore > 1.2 ? 0.45 : 0.15),
      );
      attention.gazeTargetYaw = Math.atan2(
        bestPos.x - agent.eyeOrigin.x,
        bestPos.z - agent.eyeOrigin.z,
      );
      const hd = Math.hypot(
        bestPos.x - agent.eyeOrigin.x,
        bestPos.z - agent.eyeOrigin.z,
      );
      const targetLookY =
        bestPos.y +
        (this.objects.get(bestId)?.height ?? 1.5) * 0.72 -
        agent.eyeOrigin.y;
      attention.gazeTargetPitch = Math.max(
        -0.55,
        Math.min(0.55, Math.atan2(targetLookY, Math.max(0.5, hd))),
      );
    } else if (bestMemory) {
      attention.targetId = bestMemory.entityId;
      attention.targetPos = { ...bestMemory.lastKnownPosition };
      attention.focusPriority = bestMemory.confidence;
      attention.gazeTargetYaw = Math.atan2(
        bestMemory.lastKnownPosition.x - agent.eyeOrigin.x,
        bestMemory.lastKnownPosition.z - agent.eyeOrigin.z,
      );
      attention.gazeTargetPitch = 0;
    } else {
      attention.targetId = null;
      attention.targetPos = null;
      attention.focusPriority = 0;
      attention.observationTime = 0;
      const baseVigilance =
        temperament === 'guardian' || temperament === 'sentinel' ? 0.65 : 0.35;
      attention.vigilance += (baseVigilance - attention.vigilance) * Math.min(1, dt * 0.5);
      attention.gazeTargetYaw = spec.bodyYaw;
      attention.gazeTargetPitch = 0;
    }

    // 3. Traduz percepção + memória em intenção comportamental modular
    if (bestId) {
      const perc = agent.perceived.get(bestId)!;
      const mem = agent.memories.get(bestId)!;

      if (temperament === 'prey' && mem.estimatedThreat >= 0.45 && perc.detectionLevel >= 1) {
        // Foge na direção oposta ao perigo percebido
        const awayX = spec.x - perc.lastSeenPos.x;
        const awayZ = spec.z - perc.lastSeenPos.z;
        const len = Math.hypot(awayX, awayZ) || 1;
        agent.behavior = {
          intent: 'flee',
          targetId: bestId,
          lookAtPos: { ...perc.lastSeenPos },
          moveToPos: {
            x: spec.x + (awayX / len) * 14,
            y: spec.y,
            z: spec.z + (awayZ / len) * 14,
          },
          emotionalState: 'amedrontado',
          alertShareRadius: 8,
          reason: 'Ameaça detectada por presa; iniciando fuga',
        };
        return;
      }

      if (mem.estimatedThreat >= 0.65 && perc.detectionLevel >= 2) {
        const isCombative =
          temperament === 'guardian' ||
          temperament === 'predator' ||
          temperament === 'sentinel';
        agent.behavior = {
          intent: isCombative ? 'combat_alert' : 'assess_threat',
          targetId: bestId,
          lookAtPos: { ...perc.lastSeenPos },
          moveToPos: isCombative ? { ...perc.lastSeenPos } : null,
          emotionalState: isCombative ? 'hostil' : 'alerta',
          alertShareRadius: temperament === 'guardian' ? 16 : 10,
          reason:
            perc.detectionLevel >= 4
              ? 'Ameaça confirmada visualmente'
              : 'Forma perigosa reconhecida; avaliando ameaça',
        };
        return;
      }

      if (perc.detectionLevel === 1 || (perc.zone === 'peripheral' && perc.detectionLevel <= 2)) {
        agent.behavior = {
          intent: 'observe',
          targetId: bestId,
          lookAtPos: { ...perc.lastSeenPos },
          moveToPos: null,
          emotionalState: 'curioso',
          alertShareRadius: 0,
          reason:
            perc.zone === 'peripheral'
              ? 'Movimento periférico detectado; voltando o olhar'
              : 'Presença distante detectada; observando',
        };
        return;
      }

      if (mem.emotionalState === 'amigavel' || (perc.detectionLevel >= 3 && perc.distance <= 8)) {
        agent.behavior = {
          intent: 'greet',
          targetId: bestId,
          lookAtPos: { ...perc.lastSeenPos },
          moveToPos: null,
          emotionalState: mem.emotionalState,
          alertShareRadius: 0,
          reason:
            perc.detectionLevel >= 4
              ? `Identidade confirmada: ${perc.confirmedIdentity ?? bestId}`
              : 'Indivíduo reconhecido a curta/média distância',
        };
        return;
      }

      agent.behavior = {
        intent: 'observe',
        targetId: bestId,
        lookAtPos: { ...perc.lastSeenPos },
        moveToPos: null,
        emotionalState: mem.emotionalState,
        alertShareRadius: 0,
        reason: 'Acompanhando alvo dentro do campo visual',
      };
      return;
    }

    if (bestMemory) {
      const suspiciousOrThreat =
        bestMemory.estimatedThreat >= 0.4 ||
        bestMemory.emotionalState === 'alerta' ||
        bestMemory.emotionalState === 'cauteloso' ||
        bestMemory.emotionalState === 'curioso';
      if (
        suspiciousOrThreat &&
        (temperament === 'guardian' ||
          temperament === 'predator' ||
          temperament === 'sentinel' ||
          bestMemory.estimatedThreat >= 0.5)
      ) {
        agent.behavior = {
          intent: 'search_last_known',
          targetId: bestMemory.entityId,
          lookAtPos: { ...bestMemory.lastKnownPosition },
          moveToPos: { ...bestMemory.lastKnownPosition },
          emotionalState: bestMemory.emotionalState,
          alertShareRadius: 0,
          reason: `Buscando alvo na última posição conhecida (${bestMemory.timeSinceLastSeen.toFixed(1)}s atrás)`,
        };
        return;
      }
      agent.behavior = {
        intent: 'investigate',
        targetId: bestMemory.entityId,
        lookAtPos: { ...bestMemory.lastKnownPosition },
        moveToPos: null,
        emotionalState: bestMemory.emotionalState,
        alertShareRadius: 0,
        reason: 'Mantendo atenção na última direção observada',
      };
      return;
    }

    agent.behavior = {
      intent: 'routine',
      targetId: null,
      lookAtPos: null,
      moveToPos: null,
      emotionalState: 'neutro',
      alertShareRadius: 0,
      reason: 'Nenhum estímulo visual relevante; mantendo rotina',
    };
  }

  public getAgentSnapshot(agentId: string): PvaAgentSnapshot | null {
    const agent = this.agents.get(agentId);
    if (!agent) return null;
    return {
      id: agent.spec.id,
      name: agent.spec.name,
      speciesId: agent.profile.speciesId,
      temperament: agent.temperament,
      config: { ...agent.config },
      eyeOrigin: { ...agent.eyeOrigin },
      gazeYaw: agent.gazeYaw,
      gazePitch: agent.gazePitch,
      gazeForward: { ...agent.gazeForward },
      attention: {
        ...agent.attention,
        targetPos: agent.attention.targetPos
          ? { ...agent.attention.targetPos }
          : null,
      },
      behavior: {
        ...agent.behavior,
        lookAtPos: agent.behavior.lookAtPos ? { ...agent.behavior.lookAtPos } : null,
        moveToPos: agent.behavior.moveToPos ? { ...agent.behavior.moveToPos } : null,
      },
      perceived: Array.from(agent.perceived.values()).map((p) => ({
        ...p,
        lastSeenPos: { ...p.lastSeenPos },
        samplePoints: p.samplePoints.map((s) => ({ ...s })),
      })),
      memories: Array.from(agent.memories.values()).map((m) => ({
        ...m,
        lastKnownPosition: { ...m.lastKnownPosition },
        estimatedVelocity: { ...m.estimatedVelocity },
      })),
    };
  }

  public getAgentPerceived(agentId: string, entityId: string): PvaPerceivedEntity | null {
    const agent = this.agents.get(agentId);
    const p = agent?.perceived.get(entityId);
    return p ? { ...p, lastSeenPos: { ...p.lastSeenPos } } : null;
  }

  public getAgentMemory(agentId: string, entityId: string): PvaMemoryRecord | null {
    const agent = this.agents.get(agentId);
    const m = agent?.memories.get(entityId);
    return m
      ? {
          ...m,
          lastKnownPosition: { ...m.lastKnownPosition },
          estimatedVelocity: { ...m.estimatedVelocity },
        }
      : null;
  }

  public getAgentBehavior(agentId: string): PvaBehaviorDecision | null {
    const agent = this.agents.get(agentId);
    return agent ? { ...agent.behavior } : null;
  }

  public getAgentRelativeLookOffsets(
    agentId: string,
  ): { relYaw: number; relPitch: number; wantsStop: boolean } | null {
    const agent = this.agents.get(agentId);
    if (!agent) return null;
    if (!agent.attention.targetId && agent.behavior.intent === 'routine') {
      return { relYaw: 0, relPitch: 0, wantsStop: false };
    }
    const relYaw = wrapAngleRad(agent.attention.gazeTargetYaw - agent.spec.bodyYaw);
    const relPitch = agent.attention.gazeTargetPitch;
    const targetPerc = agent.attention.targetId
      ? agent.perceived.get(agent.attention.targetId)
      : undefined;
    const wantsStop = Boolean(
      targetPerc &&
        targetPerc.visible &&
        targetPerc.distance <= 3.0 &&
        targetPerc.detectionLevel >= 2,
    );
    return { relYaw, relPitch, wantsStop };
  }

  public findNearestAgentId(x: number, z: number): string | null {
    let bestId: string | null = null;
    let bestDistSq = Infinity;
    for (let i = 0; i < this.agentOrder.length; i++) {
      const a = this.agents.get(this.agentOrder[i]);
      if (!a) continue;
      const dSq = (a.spec.x - x) ** 2 + (a.spec.z - z) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestId = a.spec.id;
      }
    }
    return bestId;
  }
}
