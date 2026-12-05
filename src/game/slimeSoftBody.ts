export type SlimeBodyRegionId = 'crown' | 'lobes' | 'tips' | 'base';

export interface SlimeSoftBodyGlobalParams {
  /** Elasticidade / resposta de mola e rebote (0.1..2.2) */
  elasticity: number;
  /** Viscosidade / arrasto interno e acoplamento fluido (0.1..2.5) */
  viscosity: number;
  /** Rigidez estrutural da massa (10..120) */
  stiffness: number;
  /** Intensidade da gravidade sobre saliências e escorrimento (0..2.5) */
  gravity: number;
  /** Tensão superficial / coesão entre regiões vizinhas (0.1..2.2) */
  surfaceTension: number;
  /** Velocidade de recuperação da forma original (0.2..2.5) */
  recoverySpeed: number;
  /** Intensidade das oscilações e ondas contínuas (0..2.2) */
  oscillationIntensity: number;
  /** Amortecimento da velocidade oscilatória (1.5..16) */
  damping: number;
  /** Sensibilidade à aceleração e mudanças de direção (0..2.5) */
  accelSensitivity: number;
  /** Intensidade da deformação ao atingir o solo / impacto (0..2.5) */
  impactIntensity: number;
}

export type SlimeRegionMultipliers = SlimeSoftBodyGlobalParams;

export interface SlimeSoftBodyConfig {
  global: SlimeSoftBodyGlobalParams;
  regions: Record<SlimeBodyRegionId, SlimeRegionMultipliers>;
}

export const SLIME_BODY_REGIONS: ReadonlyArray<{
  id: SlimeBodyRegionId;
  label: string;
}> = [
  { id: 'crown', label: 'Topo / Cúpula' },
  { id: 'lobes', label: 'Lóbulos / Saliências' },
  { id: 'tips', label: 'Extensões / Pontas' },
  { id: 'base', label: 'Base Viscosa' },
];

export const DEFAULT_SLIME_GLOBAL_PARAMS: SlimeSoftBodyGlobalParams = {
  elasticity: 1.0,
  viscosity: 1.0,
  stiffness: 42,
  gravity: 1.0,
  surfaceTension: 1.0,
  recoverySpeed: 1.0,
  oscillationIntensity: 1.0,
  damping: 6.2,
  accelSensitivity: 1.0,
  impactIntensity: 1.0,
};

export const DEFAULT_SLIME_REGION_MULTIPLIERS: Record<
  SlimeBodyRegionId,
  SlimeRegionMultipliers
> = {
  crown: {
    elasticity: 1.28,
    viscosity: 0.78,
    stiffness: 0.82,
    gravity: 0.9,
    surfaceTension: 0.95,
    recoverySpeed: 0.95,
    oscillationIntensity: 1.24,
    damping: 0.85,
    accelSensitivity: 1.25,
    impactIntensity: 1.2,
  },
  lobes: {
    elasticity: 1.15,
    viscosity: 0.96,
    stiffness: 0.9,
    gravity: 1.22,
    surfaceTension: 1.0,
    recoverySpeed: 0.92,
    oscillationIntensity: 1.18,
    damping: 0.92,
    accelSensitivity: 1.15,
    impactIntensity: 1.1,
  },
  tips: {
    elasticity: 1.32,
    viscosity: 1.08,
    stiffness: 0.76,
    gravity: 1.32,
    surfaceTension: 0.88,
    recoverySpeed: 0.86,
    oscillationIntensity: 1.26,
    damping: 0.88,
    accelSensitivity: 1.3,
    impactIntensity: 1.25,
  },
  base: {
    elasticity: 0.72,
    viscosity: 1.48,
    stiffness: 1.35,
    gravity: 1.15,
    surfaceTension: 1.22,
    recoverySpeed: 1.12,
    oscillationIntensity: 0.7,
    damping: 1.25,
    accelSensitivity: 0.75,
    impactIntensity: 1.35,
  },
};

export function createDefaultSlimeSoftBodyConfig(): SlimeSoftBodyConfig {
  return {
    global: { ...DEFAULT_SLIME_GLOBAL_PARAMS },
    regions: {
      crown: { ...DEFAULT_SLIME_REGION_MULTIPLIERS.crown },
      lobes: { ...DEFAULT_SLIME_REGION_MULTIPLIERS.lobes },
      tips: { ...DEFAULT_SLIME_REGION_MULTIPLIERS.tips },
      base: { ...DEFAULT_SLIME_REGION_MULTIPLIERS.base },
    },
  };
}

export const DEFAULT_SLIME_SOFT_BODY_CONFIG: SlimeSoftBodyConfig =
  createDefaultSlimeSoftBodyConfig();

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(1e-5, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function sanitizeParamSet(
  raw: Partial<SlimeSoftBodyGlobalParams> | undefined,
  fallback: SlimeSoftBodyGlobalParams,
  isMultiplier: boolean,
): SlimeSoftBodyGlobalParams {
  const src = raw ?? {};
  const num = (v: unknown, def: number) =>
    typeof v === 'number' && Number.isFinite(v) ? v : def;
  if (isMultiplier) {
    return {
      elasticity: clamp(num(src.elasticity, fallback.elasticity), 0.2, 2.2),
      viscosity: clamp(num(src.viscosity, fallback.viscosity), 0.2, 2.2),
      stiffness: clamp(num(src.stiffness, fallback.stiffness), 0.2, 2.2),
      gravity: clamp(num(src.gravity, fallback.gravity), 0.0, 2.2),
      surfaceTension: clamp(num(src.surfaceTension, fallback.surfaceTension), 0.2, 2.2),
      recoverySpeed: clamp(num(src.recoverySpeed, fallback.recoverySpeed), 0.2, 2.2),
      oscillationIntensity: clamp(
        num(src.oscillationIntensity, fallback.oscillationIntensity),
        0.0,
        2.2,
      ),
      damping: clamp(num(src.damping, fallback.damping), 0.2, 2.2),
      accelSensitivity: clamp(
        num(src.accelSensitivity, fallback.accelSensitivity),
        0.0,
        2.2,
      ),
      impactIntensity: clamp(
        num(src.impactIntensity, fallback.impactIntensity),
        0.0,
        2.2,
      ),
    };
  }
  return {
    elasticity: clamp(num(src.elasticity, fallback.elasticity), 0.1, 2.2),
    viscosity: clamp(num(src.viscosity, fallback.viscosity), 0.1, 2.5),
    stiffness: clamp(num(src.stiffness, fallback.stiffness), 10, 120),
    gravity: clamp(num(src.gravity, fallback.gravity), 0.0, 2.5),
    surfaceTension: clamp(num(src.surfaceTension, fallback.surfaceTension), 0.1, 2.2),
    recoverySpeed: clamp(num(src.recoverySpeed, fallback.recoverySpeed), 0.2, 2.5),
    oscillationIntensity: clamp(
      num(src.oscillationIntensity, fallback.oscillationIntensity),
      0.0,
      2.2,
    ),
    damping: clamp(num(src.damping, fallback.damping), 1.5, 16),
    accelSensitivity: clamp(
      num(src.accelSensitivity, fallback.accelSensitivity),
      0.0,
      2.5,
    ),
    impactIntensity: clamp(
      num(src.impactIntensity, fallback.impactIntensity),
      0.0,
      2.5,
    ),
  };
}

export function sanitizeSlimeSoftBodyConfig(
  partial: Partial<SlimeSoftBodyConfig> | null | undefined,
): SlimeSoftBodyConfig {
  const src = partial ?? {};
  const regionsSrc = src.regions ?? ({} as Partial<Record<SlimeBodyRegionId, Partial<SlimeRegionMultipliers>>>);
  return {
    global: sanitizeParamSet(src.global, DEFAULT_SLIME_GLOBAL_PARAMS, false),
    regions: {
      crown: sanitizeParamSet(regionsSrc.crown, DEFAULT_SLIME_REGION_MULTIPLIERS.crown, true),
      lobes: sanitizeParamSet(regionsSrc.lobes, DEFAULT_SLIME_REGION_MULTIPLIERS.lobes, true),
      tips: sanitizeParamSet(regionsSrc.tips, DEFAULT_SLIME_REGION_MULTIPLIERS.tips, true),
      base: sanitizeParamSet(regionsSrc.base, DEFAULT_SLIME_REGION_MULTIPLIERS.base, true),
    },
  };
}

/**
 * 9 nós físicos acoplados alinhados à topologia real de Slime.glb:
 * 0: Topo/Cúpula
 * 1..4: Lóbulos pendentes (+X, -X, +Z, -Z)
 * 5..8: Extensões/pontas basais (FL, BL, BR, FR)
 */
export const SLIME_NODE_COUNT = 9;

interface SlimeNodeSpec {
  region: SlimeBodyRegionId;
  restX: number;
  restY: number;
  restZ: number;
  maxDispXZ: number;
  maxDispY: number;
  phaseOffset: number;
}

export const SLIME_NODE_SPECS: readonly SlimeNodeSpec[] = [
  { region: 'crown', restX: 0.0, restY: 0.44, restZ: 0.02, maxDispXZ: 0.16, maxDispY: 0.16, phaseOffset: 0.0 },
  { region: 'lobes', restX: 0.26, restY: 0.21, restZ: 0.0, maxDispXZ: 0.14, maxDispY: 0.13, phaseOffset: 0.8 },
  { region: 'lobes', restX: -0.28, restY: 0.23, restZ: -0.02, maxDispXZ: 0.14, maxDispY: 0.13, phaseOffset: 2.3 },
  { region: 'lobes', restX: 0.0, restY: 0.19, restZ: 0.25, maxDispXZ: 0.14, maxDispY: 0.12, phaseOffset: 3.9 },
  { region: 'lobes', restX: 0.0, restY: 0.19, restZ: -0.25, maxDispXZ: 0.14, maxDispY: 0.12, phaseOffset: 5.1 },
  { region: 'tips', restX: -0.42, restY: 0.04, restZ: 0.25, maxDispXZ: 0.17, maxDispY: 0.08, phaseOffset: 1.4 },
  { region: 'tips', restX: -0.28, restY: 0.04, restZ: -0.36, maxDispXZ: 0.17, maxDispY: 0.08, phaseOffset: 3.1 },
  { region: 'tips', restX: 0.34, restY: 0.04, restZ: -0.28, maxDispXZ: 0.17, maxDispY: 0.08, phaseOffset: 4.5 },
  { region: 'tips', restX: 0.4, restY: 0.04, restZ: 0.16, maxDispXZ: 0.17, maxDispY: 0.08, phaseOffset: 5.8 },
];

// Arestas de coesão / tensão superficial formando uma malha contínua acoplada
const COHESION_EDGES: ReadonlyArray<readonly [number, number, number]> = [
  [0, 1, 1.0],
  [0, 2, 1.0],
  [0, 3, 1.0],
  [0, 4, 1.0],
  [1, 3, 0.9],
  [3, 2, 0.9],
  [2, 4, 0.9],
  [4, 1, 0.9],
  [1, 7, 0.85],
  [1, 8, 0.85],
  [2, 5, 0.85],
  [2, 6, 0.85],
  [3, 5, 0.85],
  [3, 8, 0.85],
  [4, 6, 0.85],
  [4, 7, 0.85],
  [5, 6, 0.72],
  [6, 7, 0.72],
  [7, 8, 0.72],
  [8, 5, 0.72],
];

export interface SlimeSoftBodyState {
  initialized: boolean;
  dispX: Float32Array;
  dispY: Float32Array;
  dispZ: Float32Array;
  velX: Float32Array;
  velY: Float32Array;
  velZ: Float32Array;
  swell: Float32Array;
  swellVel: Float32Array;
  squashY: number;
  squashYVel: number;
  squashXZ: number;
  shearX: number;
  shearXVel: number;
  shearZ: number;
  shearZVel: number;
  baseSpread: number;
  baseSpreadVel: number;
  prevWorldX: number;
  prevWorldZ: number;
  prevVx: number;
  prevVz: number;
  prevYaw: number;
  prevVerticalY: number;
  prevVerticalVel: number;
  landingImpulse: number;
  stopImpulse: number;
  prevSpeedNorm: number;
  travelAngle: number;
}

export interface SlimeSoftBodyStepInput {
  dt: number;
  elapsed: number;
  worldX: number;
  worldZ: number;
  yaw: number;
  verticalY: number;
  isAirborne?: boolean;
  /** Impulso extra externo (ex.: impacto de bote/ataque ou morte) */
  externalImpact?: number;
  /** Fator de derretimento na morte (0..1) */
  deathMelt?: number;
  /** Seed para assincronia orgânica entre múltiplos slimes */
  seed?: number;
}

export interface SlimeSoftBodyResolvedFrame {
  /** 9 vetores [dx, dy, dz, swell] */
  nodes: Array<[number, number, number, number]>;
  squashY: number;
  squashXZ: number;
  shearX: number;
  shearZ: number;
  elapsed: number;
  waveIntensity: number;
  rippleAmp: number;
  surfaceTension: number;
  dripAmount: number;
  travelAngle: number;
  deathMelt: number;
  baseSpread: number;
}

export function createSlimeSoftBodyState(): SlimeSoftBodyState {
  return {
    initialized: false,
    dispX: new Float32Array(SLIME_NODE_COUNT),
    dispY: new Float32Array(SLIME_NODE_COUNT),
    dispZ: new Float32Array(SLIME_NODE_COUNT),
    velX: new Float32Array(SLIME_NODE_COUNT),
    velY: new Float32Array(SLIME_NODE_COUNT),
    velZ: new Float32Array(SLIME_NODE_COUNT),
    swell: new Float32Array(SLIME_NODE_COUNT),
    swellVel: new Float32Array(SLIME_NODE_COUNT),
    squashY: 1,
    squashYVel: 0,
    squashXZ: 1,
    shearX: 0,
    shearXVel: 0,
    shearZ: 0,
    shearZVel: 0,
    baseSpread: 0,
    baseSpreadVel: 0,
    prevWorldX: 0,
    prevWorldZ: 0,
    prevVx: 0,
    prevVz: 0,
    prevYaw: 0,
    prevVerticalY: 0,
    prevVerticalVel: 0,
    landingImpulse: 0,
    stopImpulse: 0,
    prevSpeedNorm: 0,
    travelAngle: 0,
  };
}

export function resetSlimeSoftBodyState(state: SlimeSoftBodyState): void {
  state.initialized = false;
  state.dispX.fill(0);
  state.dispY.fill(0);
  state.dispZ.fill(0);
  state.velX.fill(0);
  state.velY.fill(0);
  state.velZ.fill(0);
  state.swell.fill(0);
  state.swellVel.fill(0);
  state.squashY = 1;
  state.squashYVel = 0;
  state.squashXZ = 1;
  state.shearX = 0;
  state.shearXVel = 0;
  state.shearZ = 0;
  state.shearZVel = 0;
  state.baseSpread = 0;
  state.baseSpreadVel = 0;
  state.prevVx = 0;
  state.prevVz = 0;
  state.prevVerticalY = 0;
  state.prevVerticalVel = 0;
  state.landingImpulse = 0;
  state.stopImpulse = 0;
  state.prevSpeedNorm = 0;
}

function shortestAngleDiff(a: number, b: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function stepSlimeSoftBodyPhysics(
  state: SlimeSoftBodyState,
  input: SlimeSoftBodyStepInput,
  rawConfig: SlimeSoftBodyConfig = DEFAULT_SLIME_SOFT_BODY_CONFIG,
): SlimeSoftBodyResolvedFrame {
  const cfg = sanitizeSlimeSoftBodyConfig(rawConfig);
  const g = cfg.global;
  const seed = input.seed ?? 0;
  const dt = clamp(input.dt, 0, 0.05);
  const deathMelt = clamp(input.deathMelt ?? 0, 0, 1);

  if (!state.initialized || dt <= 1e-5) {
    state.initialized = true;
    state.prevWorldX = input.worldX;
    state.prevWorldZ = input.worldZ;
    state.prevVx = 0;
    state.prevVz = 0;
    state.prevYaw = input.yaw;
    state.prevVerticalY = input.verticalY;
    state.prevVerticalVel = 0;
    return buildResolvedFrame(state, cfg, input.elapsed, 0, deathMelt);
  }

  // Teleporte brusco reseta derivadas sem explodir molas
  const jumpDist = Math.hypot(
    input.worldX - state.prevWorldX,
    input.worldZ - state.prevWorldZ,
  );
  let vxWorld = (input.worldX - state.prevWorldX) / dt;
  let vzWorld = (input.worldZ - state.prevWorldZ) / dt;
  if (jumpDist > 2.2) {
    vxWorld = 0;
    vzWorld = 0;
    state.prevVx = 0;
    state.prevVz = 0;
  }
  state.prevWorldX = input.worldX;
  state.prevWorldZ = input.worldZ;

  const axWorld = clamp((vxWorld - state.prevVx) / dt, -35, 35);
  const azWorld = clamp((vzWorld - state.prevVz) / dt, -35, 35);
  state.prevVx = vxWorld;
  state.prevVz = vzWorld;

  const dYaw = shortestAngleDiff(state.prevYaw, input.yaw);
  state.prevYaw = input.yaw;
  const turnRate = clamp(dYaw / dt, -8, 8);

  // Projeção para eixos locais do slime (+Z frente, +X esquerda)
  const sinY = Math.sin(input.yaw);
  const cosY = Math.cos(input.yaw);
  const localFwdSpeed = vxWorld * sinY + vzWorld * cosY;
  const localLatSpeed = vxWorld * cosY - vzWorld * sinY;
  const localFwdAccel = axWorld * sinY + azWorld * cosY;
  const localLatAccel = axWorld * cosY - azWorld * sinY;

  const speed = Math.hypot(vxWorld, vzWorld);
  const speedNorm = clamp(speed / 2.6, 0, 1.8);

  // Detecta parada brusca para manter oscilação residual da gelatina
  if (state.prevSpeedNorm > 0.35 && speedNorm < 0.14) {
    state.stopImpulse = clamp(
      state.stopImpulse + state.prevSpeedNorm * 0.55,
      0,
      1.2,
    );
  }
  state.prevSpeedNorm = speedNorm;
  state.stopImpulse *= Math.exp(-3.6 * dt);

  // Detecta subida, queda e impacto de aterrissagem
  const verticalVel = clamp((input.verticalY - state.prevVerticalY) / dt, -14, 14);
  const verticalAccel = clamp(
    (verticalVel - state.prevVerticalVel) / dt,
    -50,
    50,
  );
  const touchedFloor =
    input.verticalY <= 0.08 &&
    ((state.prevVerticalY > 0.01 && input.verticalY <= 0.01 && state.prevVerticalVel < -0.4) ||
      (state.prevVerticalVel < -0.55 && verticalVel >= -0.15));
  if (touchedFloor || (input.externalImpact ?? 0) > 0.05) {
    const impactForce = Math.max(
      -state.prevVerticalVel * 0.24,
      input.externalImpact ?? 0,
    );
    const scaledImpact = impactForce * g.impactIntensity;
    state.landingImpulse = clamp(
      state.landingImpulse + scaledImpact,
      0,
      1.4,
    );
    state.squashYVel = clamp(
      state.squashYVel - scaledImpact * 2.2 * cfg.regions.base.impactIntensity,
      -8,
      8,
    );
  }
  state.prevVerticalY = input.verticalY;
  state.prevVerticalVel = verticalVel;
  state.landingImpulse *= Math.exp(-4.5 * dt);

  if (speed > 0.12) {
    state.travelAngle = Math.atan2(localLatSpeed, localFwdSpeed);
  }

  // Perfis comportamentais contínuos: Idle / Caminhada / Corrida / Salto
  const t = input.elapsed + seed * 1.73;
  const wIdle = 1 - smoothstep(0.05, 0.35, speedNorm);
  const wWalk = smoothstep(0.06, 0.32, speedNorm) * (1 - smoothstep(0.58, 0.92, speedNorm));
  const wRun = smoothstep(0.55, 1.05, speedNorm);
  const airborneFactor = input.isAirborne || input.verticalY > 0.04 ? 1 : 0;

  // Alvos globais do corpo mole (squash & stretch preservando volume + cisalhamento inercial)
  const baseReg = cfg.regions.base;
  const crownReg = cfg.regions.crown;

  const idleBreathY =
    (Math.sin(t * 2.5) * 0.055 + Math.sin(t * 1.37 + 0.8) * 0.028) *
    wIdle *
    g.oscillationIntensity;
  const walkCompress =
    Math.sin(t * 6.4) * 0.085 * wWalk * g.oscillationIntensity;
  const runSquash =
    (-0.07 + Math.sin(t * 9.8) * 0.11) * wRun * g.oscillationIntensity;
  const airStretchY =
    airborneFactor > 0
      ? clamp(Math.abs(verticalVel) * 0.055 + verticalVel * 0.045, -0.1, 0.34) +
        clamp(verticalAccel * 0.005, -0.08, 0.12)
      : 0;
  const impactSquashY =
    -state.landingImpulse * 0.42 * baseReg.impactIntensity;
  const gravitySagY =
    -clamp((g.gravity - 1.0) * 0.075, -0.06, 0.14);

  const targetSquashY = clamp(
    lerp(
      1.0 +
        idleBreathY +
        walkCompress +
        runSquash +
        airStretchY +
        impactSquashY +
        gravitySagY,
      0.08,
      deathMelt,
    ),
    0.07,
    1.48,
  );

  const targetBaseSpread = clamp(
    state.landingImpulse * 0.34 * g.impactIntensity * baseReg.impactIntensity +
      wRun * 0.055 +
      deathMelt * 0.62,
    0,
    0.75,
  );

  const accelScale = g.accelSensitivity * 0.022;
  const targetShearZ = clamp(
    -localFwdAccel * accelScale * crownReg.accelSensitivity -
      localFwdSpeed * 0.022 * g.accelSensitivity * (1 + 0.35 * wRun) +
      Math.sin(t * 1.15) * 0.022 * wIdle * g.oscillationIntensity +
      state.stopImpulse * 0.18,
    -0.28,
    0.28,
  );
  const targetShearX = clamp(
    -localLatAccel * accelScale * crownReg.accelSensitivity -
      turnRate * (0.045 + 0.035 * speedNorm) * g.accelSensitivity +
      Math.sin(t * 0.88 + 1.2) * 0.024 * wIdle * g.oscillationIntensity,
    -0.28,
    0.28,
  );

  // Sub-passos para estabilidade numérica independente de framerate
  const subSteps = dt > 1 / 65 ? 2 : 1;
  const h = dt / subSteps;

  const globalStiff = g.stiffness * g.recoverySpeed;
  const globalDamp = g.damping * (0.72 + 0.34 * g.viscosity);
  const tensionK = g.surfaceTension * 24.0;
  const viscCouple = g.viscosity * 2.4;

  for (let step = 0; step < subSteps; step++) {
    // Integração do corpo global (squashY, shearX, shearZ, baseSpread)
    const bodyStiff = globalStiff * (0.78 + 0.32 * crownReg.stiffness) / Math.max(0.35, g.elasticity * 0.6 + 0.4);
    const bodyDamp = globalDamp * crownReg.damping;
    state.squashYVel += ((targetSquashY - state.squashY) * bodyStiff - state.squashYVel * bodyDamp) * h;
    state.squashY = clamp(state.squashY + state.squashYVel * h, 0.06, 1.55);

    state.baseSpreadVel +=
      ((targetBaseSpread - state.baseSpread) * (globalStiff * 1.15 * baseReg.recoverySpeed) -
        state.baseSpreadVel * (globalDamp * baseReg.damping)) *
      h;
    state.baseSpread = clamp(state.baseSpread + state.baseSpreadVel * h, -0.1, 0.8);

    state.shearXVel += ((targetShearX - state.shearX) * bodyStiff - state.shearXVel * bodyDamp) * h;
    state.shearZVel += ((targetShearZ - state.shearZ) * bodyStiff - state.shearZVel * bodyDamp) * h;
    state.shearX = clamp(state.shearX + state.shearXVel * h, -0.34, 0.34);
    state.shearZ = clamp(state.shearZ + state.shearZVel * h, -0.34, 0.34);

    // Conservação de volume suavizada pela tensão superficial
    const rawXZ = 1 / Math.sqrt(Math.max(0.28, state.squashY));
    state.squashXZ = clamp(lerp(1.0, rawXZ, clamp(0.75 + 0.25 * g.elasticity, 0.4, 1.25)), 0.72, 1.68);

    // Integração dos 9 nós acoplados + forças de coesão/tensão superficial entre vizinhos
    for (let i = 0; i < SLIME_NODE_COUNT; i++) {
      const spec = SLIME_NODE_SPECS[i];
      const reg = cfg.regions[spec.region];
      const effElast = g.elasticity * reg.elasticity;
      const effVisc = g.viscosity * reg.viscosity;
      const effStiff = (g.stiffness * reg.stiffness * (g.recoverySpeed * reg.recoverySpeed)) / Math.max(0.4, effElast * 0.55 + 0.45);
      const effDamp = g.damping * reg.damping * (0.68 + 0.38 * effVisc);
      const effGrav = g.gravity * reg.gravity;
      const effOsc = g.oscillationIntensity * reg.oscillationIntensity;
      const effAccel = g.accelSensitivity * reg.accelSensitivity;
      const effImpact = g.impactIntensity * reg.impactIntensity;

      const radLen = Math.max(0.05, Math.hypot(spec.restX, spec.restZ));
      const dirX = spec.restX / radLen;
      const dirZ = spec.restZ / radLen;

      // Comportamento de derretimento e reintegração orgânica contínua para saliências e pontas
      const meltSlow =
        Math.sin(t * 1.05 + spec.phaseOffset) * 0.6 +
        Math.sin(t * 1.72 + spec.phaseOffset * 1.3) * 0.4;
      const meltDroop = smoothstep(-0.2, 0.9, meltSlow); // 0 -> retraindo/reintegrando, 1 -> escorrendo/alongando

      // Alvo inercial e ondulatório específico da região
      let targetDx = 0;
      let targetDy = 0;
      let targetDz = 0;
      let targetSwell = 0;

      // Inércia de aceleração, curvas e parada brusca (regiões mais leves atrasam mais)
      const lagFactor = spec.region === 'crown' ? 1.25 : spec.region === 'lobes' ? 1.05 : 0.85;
      targetDx +=
        (-localLatAccel * 0.011 * lagFactor - turnRate * spec.restZ * 0.032) * effAccel;
      targetDz +=
        (-localFwdAccel * 0.011 * lagFactor +
          turnRate * spec.restX * 0.032 -
          localFwdSpeed * 0.014 * (1 + 0.5 * wRun)) *
        effAccel;

      if (spec.region === 'crown') {
        // Cúpula oscila com respiração, balanço lateral e estica no salto
        targetDx += Math.sin(t * 1.85 + 0.4) * 0.026 * effOsc;
        targetDz += Math.cos(t * 1.52 + 1.1) * 0.024 * effOsc;
        targetDy +=
          (Math.sin(t * 2.55) * 0.025 * effOsc +
            clamp(verticalVel * 0.038, -0.08, 0.12) -
            state.landingImpulse * 0.11 * effImpact -
            0.016 * (effGrav - 1.0)) *
          (1 - deathMelt);
        targetSwell = Math.sin(t * 2.2) * 0.04 * effOsc;
      } else if (spec.region === 'lobes') {
        // Lóbulos pendentes escorrem pela gravidade, balançam e se reintegram à massa
        const lobeSway = Math.sin(t * (1.9 + speedNorm * 3.1) + spec.phaseOffset);
        const lobeCross = Math.cos(t * (1.45 + speedNorm * 2.4) + spec.phaseOffset * 0.7);
        targetDx += (dirX * 0.026 * meltDroop + lobeCross * 0.028 * (1 + wRun * 0.65)) * effOsc;
        targetDz += (dirZ * 0.026 * meltDroop + lobeSway * 0.028 * (1 + wRun * 0.65)) * effOsc;
        targetDy +=
          (-0.028 * effGrav * (0.35 + 0.65 * meltDroop) +
            Math.sin(t * 2.8 + spec.phaseOffset) * 0.022 * effOsc -
            verticalVel * 0.026 -
            state.landingImpulse * 0.075 * effImpact) *
          (1 - deathMelt);
        // Protuberância cresce ao escorrer e reabsorve ao retrair
        targetSwell = (meltDroop * 0.075 - 0.025) * effOsc + state.landingImpulse * 0.08 * effImpact;
      } else {
        // Extensões / pontas basais alongam, contraem e acompanham curvas e corrida com atraso
        const tipWave = Math.sin(t * (1.65 + speedNorm * 3.4) + spec.phaseOffset);
        const isTrailing = dirZ * localFwdSpeed < 0;
        const runStretch = isTrailing ? wRun * 0.075 : wWalk * 0.022;
        const radialCreep =
          (meltDroop * 0.042 * (0.6 + 0.4 * effGrav) +
            tipWave * 0.024 +
            runStretch +
            state.landingImpulse * 0.095 * effImpact) *
          (0.6 + 0.4 * effOsc);
        targetDx += dirX * radialCreep - dirZ * tipWave * 0.02 * effOsc;
        targetDz += dirZ * radialCreep + dirX * tipWave * 0.02 * effOsc;
        targetDy +=
          (0.012 * Math.max(0, -tipWave) * effOsc -
            0.008 * effGrav * meltDroop -
            verticalVel * 0.015) *
          (1 - deathMelt);
        targetSwell = (meltDroop * 0.065 - 0.02) * effOsc;
      }

      if (deathMelt > 0.01) {
        targetDx += dirX * 0.11 * deathMelt;
        targetDz += dirZ * 0.11 * deathMelt;
        targetDy -= 0.06 * deathMelt;
      }

      // Força restauradora de mola
      let fx = (targetDx - state.dispX[i]) * effStiff;
      let fy = (targetDy - state.dispY[i]) * effStiff;
      let fz = (targetDz - state.dispZ[i]) * effStiff;

      // Forças de coesão, tensão superficial e acoplamento viscoso com vizinhos conectados
      const localTension = tensionK * reg.surfaceTension;
      for (const [a, b, edgeW] of COHESION_EDGES) {
        if (a !== i && b !== i) continue;
        const j = a === i ? b : a;
        const kEdge = localTension * edgeW;
        fx += (state.dispX[j] - state.dispX[i]) * kEdge + (state.velX[j] - state.velX[i]) * viscCouple * edgeW;
        fy += (state.dispY[j] - state.dispY[i]) * kEdge + (state.velY[j] - state.velY[i]) * viscCouple * edgeW;
        fz += (state.dispZ[j] - state.dispZ[i]) * kEdge + (state.velZ[j] - state.velZ[i]) * viscCouple * edgeW;
      }

      state.velX[i] = clamp(state.velX[i] + (fx - state.velX[i] * effDamp) * h, -4.5, 4.5);
      state.velY[i] = clamp(state.velY[i] + (fy - state.velY[i] * effDamp) * h, -4.5, 4.5);
      state.velZ[i] = clamp(state.velZ[i] + (fz - state.velZ[i] * effDamp) * h, -4.5, 4.5);

      state.dispX[i] = clamp(state.dispX[i] + state.velX[i] * h, -spec.maxDispXZ, spec.maxDispXZ);
      state.dispY[i] = clamp(state.dispY[i] + state.velY[i] * h, -spec.maxDispY, spec.maxDispY);
      state.dispZ[i] = clamp(state.dispZ[i] + state.velZ[i] * h, -spec.maxDispXZ, spec.maxDispXZ);

      // Impede que pontas basais afundem abaixo do solo
      if (spec.region === 'tips' && spec.restY + state.dispY[i] < 0.008) {
        state.dispY[i] = 0.008 - spec.restY;
        if (state.velY[i] < 0) state.velY[i] *= -0.15;
      }

      state.swellVel[i] +=
        ((targetSwell - state.swell[i]) * effStiff * 0.8 -
          state.swellVel[i] * effDamp) *
        h;
      state.swell[i] = clamp(state.swell[i] + state.swellVel[i] * h, -0.14, 0.22);
    }
  }

  return buildResolvedFrame(state, cfg, t, speedNorm, deathMelt);
}

function buildResolvedFrame(
  state: SlimeSoftBodyState,
  cfg: SlimeSoftBodyConfig,
  elapsed: number,
  speedNorm: number,
  deathMelt: number,
): SlimeSoftBodyResolvedFrame {
  const nodes: Array<[number, number, number, number]> = [];
  for (let i = 0; i < SLIME_NODE_COUNT; i++) {
    nodes.push([
      state.dispX[i],
      state.dispY[i],
      state.dispZ[i],
      state.swell[i],
    ]);
  }
  const waveIntensity =
    cfg.global.oscillationIntensity * (0.42 + 0.58 * clamp(speedNorm, 0, 1.3));
  const rippleAmp =
    (0.011 + 0.014 * clamp(speedNorm, 0, 1.3) + state.landingImpulse * 0.022 + state.stopImpulse * 0.015) *
    cfg.global.oscillationIntensity *
    (1 - deathMelt * 0.75);

  return {
    nodes,
    squashY: state.squashY,
    squashXZ: state.squashXZ,
    shearX: state.shearX,
    shearZ: state.shearZ,
    elapsed,
    waveIntensity,
    rippleAmp,
    surfaceTension: cfg.global.surfaceTension,
    dripAmount: cfg.global.gravity * 0.024 * cfg.global.oscillationIntensity,
    travelAngle: state.travelAngle,
    deathMelt,
    baseSpread: state.baseSpread,
  };
}
