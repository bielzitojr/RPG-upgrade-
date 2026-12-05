export interface TigerTailPhysicsConfig {
  /** Multiplicador global da influência da física procedural sobre a cauda (0..2) */
  intensity: number;
  /** Rigidez da mola restauradora (10..90) */
  stiffness: number;
  /** Elasticidade / acoplamento elástico entre os segmentos Base -> Meio -> Ponta (0.1..1.5) */
  elasticity: number;
  /** Amortecimento da velocidade angular para estabilização suave sem tremulação (1.5..14) */
  damping: number;
  /** Influência da gravidade ao longo da cadeia da cauda (-0.5..2.5) */
  gravity: number;
}

export const DEFAULT_TIGER_TAIL_PHYSICS_CONFIG: TigerTailPhysicsConfig = {
  intensity: 1.0,
  stiffness: 36,
  elasticity: 0.78,
  damping: 5.8,
  gravity: 0.75,
};

export interface TigerTailPhysicsState {
  initialized: boolean;
  pitchOffsets: [number, number, number];
  pitchVels: [number, number, number];
  yawOffsets: [number, number, number];
  yawVels: [number, number, number];
  prevBasePitch: [number, number, number];
  prevBaseYaw: [number, number, number];
  prevVx: number;
  prevVz: number;
  prevVerticalY: number;
  prevVerticalVel: number;
  landingImpulse: number;
}

export interface TigerTailStepInput {
  dt: number;
  elapsed: number;
  yaw: number;
  vx: number;
  vz: number;
  turnRate: number;
  speedNorm: number;
  verticalY: number;
  isAirborne: boolean;
  /** Rotação base da animação (radianos) para Base, Meio e Ponta [X, Y] */
  basePose: {
    baseX: number;
    baseY: number;
    midX: number;
    midY: number;
    tipX: number;
    tipY: number;
  };
}

export interface TigerTailResolvedAngles {
  baseX: number;
  baseY: number;
  midX: number;
  midY: number;
  tipX: number;
  tipY: number;
}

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

/**
 * Animação-base orgânica da cauda em Idle (0 = relaxado, 0.5 = atento, 1 = alerta).
 * Produz ondas assimétricas lentas com propagação da base à ponta, variações sutis
 * de elevação/curvatura e liberdade independente na ponta sem repetição mecânica.
 */
export function solveTigerTailIdlePose(
  elapsed: number,
  alertness = 0.15,
): TigerTailResolvedAngles {
  const alert = clamp(alertness, 0, 1);

  // Modulação lenta assimétrica de ritmo e deriva lateral (frequências não comensuráveis, média equilibrada)
  const slowDrift =
    Math.sin(elapsed * 0.42 + 0.4) * 0.55 + Math.sin(elapsed * 0.68 + 1.9) * 0.45;
  const waveSpeed = lerp(0.88, 1.18, alert);
  const wavePhase =
    elapsed * waveSpeed +
    Math.sin(elapsed * 0.52 + 0.7) * 0.58 +
    Math.sin(elapsed * 0.29) * 0.34;

  // Propagação progressiva da ondulação da base até a ponta
  const pBase = wavePhase;
  const pMid = wavePhase - lerp(0.72, 0.54, alert);
  const pTip = wavePhase - lerp(1.48, 1.16, alert);

  // Oscilação lateral suave, ampla e assimétrica (ponta com liberdade perceptível da câmera do jogo)
  const baseYawAmp = lerp(0.155, 0.082, alert);
  const midYawAmp = lerp(0.31, 0.19, alert);
  const tipYawAmp = lerp(0.46, 0.31, alert);

  const asymBase =
    Math.sin(pBase) * 0.72 +
    Math.sin(pBase * 1.618 + 0.85) * 0.28 +
    slowDrift * 0.16;
  const asymMid =
    Math.sin(pMid) * 0.68 +
    Math.sin(pMid * 1.618 + 1.15) * 0.32 +
    slowDrift * 0.18;
  const asymTip =
    Math.sin(pTip) * 0.64 +
    Math.sin(pTip * 1.732 + 1.55) * 0.36 +
    slowDrift * 0.2;

  // Movimentos independentes na ponta (pequenos desvios e flexões orgânicas)
  const tipGate = smoothstep(0.24, 0.88, 0.5 + 0.5 * Math.sin(elapsed * 0.64 + 2.1));
  const tipIndependentYaw =
    Math.sin(elapsed * lerp(1.75, 2.55, alert) + Math.sin(elapsed * 0.73) * 0.7) *
    lerp(0.16, 0.22, alert) *
    tipGate;

  const baseY = asymBase * baseYawAmp;
  const midY = asymMid * midYawAmp;
  const tipY = asymTip * tipYawAmp + tipIndependentYaw;

  // Postura vertical (curvatura em S/J felina):
  // Relaxado -> pendente e macia; Atento -> erguida equilibrada; Alerta -> firme e elevada
  const baseRestX =
    alert < 0.5
      ? lerp(-0.14, 0.02, alert * 2)
      : lerp(0.02, 0.18, (alert - 0.5) * 2);
  const midRestX =
    alert < 0.5
      ? lerp(0.16, 0.12, alert * 2)
      : lerp(0.12, -0.05, (alert - 0.5) * 2);
  const tipRestX =
    alert < 0.5
      ? lerp(0.32, 0.24, alert * 2)
      : lerp(0.24, 0.18, (alert - 0.5) * 2);

  // Elevações, descidas e mudanças orgânicas de curvatura ao longo da cauda
  const breathLift = Math.sin(elapsed * 1.24 + 0.5) * 0.045;
  const baseX =
    baseRestX +
    breathLift +
    Math.sin(pBase * 0.85 + 0.9) * lerp(0.075, 0.048, alert);
  const midX =
    midRestX +
    Math.sin(pMid * 1.12 + 0.35) * lerp(0.115, 0.075, alert) +
    Math.sin(elapsed * 0.58 + 2.0) * 0.055;
  const alertTipTension =
    alert > 0.4
      ? smoothstep(0.45, 0.94, Math.sin(elapsed * 1.48 + 0.4)) * 0.15 * ((alert - 0.4) / 0.6)
      : 0;
  const tipX =
    tipRestX +
    Math.sin(pTip * 1.25 + 1.1) * lerp(0.155, 0.165, alert) +
    Math.sin(elapsed * 1.92 + 0.7) * 0.075 * tipGate +
    alertTipTension;

  return {
    baseX,
    baseY,
    midX,
    midY,
    tipX,
    tipY,
  };
}

export function sanitizeTigerTailPhysicsConfig(
  partial: Partial<TigerTailPhysicsConfig> | null | undefined,
): TigerTailPhysicsConfig {
  const src = partial ?? {};
  const num = (v: unknown, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  return {
    intensity: clamp(num(src.intensity, DEFAULT_TIGER_TAIL_PHYSICS_CONFIG.intensity), 0, 2),
    stiffness: clamp(num(src.stiffness, DEFAULT_TIGER_TAIL_PHYSICS_CONFIG.stiffness), 10, 90),
    elasticity: clamp(num(src.elasticity, DEFAULT_TIGER_TAIL_PHYSICS_CONFIG.elasticity), 0.1, 1.5),
    damping: clamp(num(src.damping, DEFAULT_TIGER_TAIL_PHYSICS_CONFIG.damping), 1.5, 14),
    gravity: clamp(num(src.gravity, DEFAULT_TIGER_TAIL_PHYSICS_CONFIG.gravity), -0.5, 2.5),
  };
}

export function createTigerTailPhysicsState(): TigerTailPhysicsState {
  return {
    initialized: false,
    pitchOffsets: [0, 0, 0],
    pitchVels: [0, 0, 0],
    yawOffsets: [0, 0, 0],
    yawVels: [0, 0, 0],
    prevBasePitch: [0, 0, 0],
    prevBaseYaw: [0, 0, 0],
    prevVx: 0,
    prevVz: 0,
    prevVerticalY: 0,
    prevVerticalVel: 0,
    landingImpulse: 0,
  };
}

export function resetTigerTailPhysicsState(state: TigerTailPhysicsState): void {
  state.initialized = false;
  state.pitchOffsets[0] = 0;
  state.pitchOffsets[1] = 0;
  state.pitchOffsets[2] = 0;
  state.pitchVels[0] = 0;
  state.pitchVels[1] = 0;
  state.pitchVels[2] = 0;
  state.yawOffsets[0] = 0;
  state.yawOffsets[1] = 0;
  state.yawOffsets[2] = 0;
  state.yawVels[0] = 0;
  state.yawVels[1] = 0;
  state.yawVels[2] = 0;
  state.prevBasePitch[0] = 0;
  state.prevBasePitch[1] = 0;
  state.prevBasePitch[2] = 0;
  state.prevBaseYaw[0] = 0;
  state.prevBaseYaw[1] = 0;
  state.prevBaseYaw[2] = 0;
  state.prevVx = 0;
  state.prevVz = 0;
  state.prevVerticalY = 0;
  state.prevVerticalVel = 0;
  state.landingImpulse = 0;
}

// Distribuição física progressiva da raiz até a ponta da cauda
const SEG_STIFFNESS_MULT: readonly [number, number, number] = [1.28, 1.0, 0.72];
const SEG_DAMPING_MULT: readonly [number, number, number] = [1.08, 1.0, 0.88];
const SEG_INERTIA_MULT: readonly [number, number, number] = [0.65, 1.05, 1.38];
const SEG_GRAVITY_MULT: readonly [number, number, number] = [0.06, 0.11, 0.17];
const SEG_BASE_LAG_MULT: readonly [number, number, number] = [0.014, 0.028, 0.046];

const PITCH_BOUNDS: readonly [readonly [number, number], readonly [number, number], readonly [number, number]] = [
  [-0.78, 0.62],
  [-0.86, 0.72],
  [-0.96, 0.82],
];

const YAW_BOUNDS: readonly [readonly [number, number], readonly [number, number], readonly [number, number]] = [
  [-0.72, 0.72],
  [-0.86, 0.86],
  [-0.98, 0.98],
];

/**
 * Simula física procedural Spring Bone em 3 segmentos (TigreTailBase, TigreTailMid, TigreTailTip)
 * acoplada ao movimento da animação-base, garantindo elasticidade, inércia e limites anatômicos.
 */
export function stepTigerTailPhysics(
  state: TigerTailPhysicsState,
  input: TigerTailStepInput,
  rawConfig: TigerTailPhysicsConfig = DEFAULT_TIGER_TAIL_PHYSICS_CONFIG,
): TigerTailResolvedAngles {
  const cfg = sanitizeTigerTailPhysicsConfig(rawConfig);
  const dtClamped = clamp(input.dt, 0, 0.05);

  const curBasePitch: [number, number, number] = [
    input.basePose.baseX,
    input.basePose.midX,
    input.basePose.tipX,
  ];
  const curBaseYaw: [number, number, number] = [
    input.basePose.baseY,
    input.basePose.midY,
    input.basePose.tipY,
  ];

  if (!state.initialized || dtClamped <= 1e-5) {
    state.initialized = true;
    state.prevVx = input.vx;
    state.prevVz = input.vz;
    state.prevVerticalY = input.verticalY;
    state.prevVerticalVel = 0;
    state.landingImpulse = 0;
    for (let i = 0; i < 3; i++) {
      state.prevBasePitch[i] = curBasePitch[i];
      state.prevBaseYaw[i] = curBaseYaw[i];
    }
    return applyTailConstraints(state, input.basePose, cfg.intensity);
  }

  // Vetor frontal e lateral no plano XZ
  const fwdX = Math.sin(input.yaw);
  const fwdZ = Math.cos(input.yaw);
  const leftX = Math.cos(input.yaw);
  const leftZ = -Math.sin(input.yaw);

  const axWorld = clamp((input.vx - state.prevVx) / dtClamped, -42, 42);
  const azWorld = clamp((input.vz - state.prevVz) / dtClamped, -42, 42);
  state.prevVx = input.vx;
  state.prevVz = input.vz;

  // Aceleração nos eixos locais do tigre
  const localFwdAccel = axWorld * fwdX + azWorld * fwdZ;
  const localLatAccel = axWorld * leftX + azWorld * leftZ;
  const localFwdSpeed = input.vx * fwdX + input.vz * fwdZ;

  // Movimento vertical (saltos, quedas e aterrissagens)
  const verticalVel = clamp((input.verticalY - state.prevVerticalY) / dtClamped, -18, 18);
  const verticalAccel = clamp((verticalVel - state.prevVerticalVel) / dtClamped, -60, 60);
  if (state.prevVerticalVel < -1.1 && verticalVel >= -0.35 && !input.isAirborne) {
    state.landingImpulse = clamp(-state.prevVerticalVel * 0.24, 0.15, 0.95);
  }
  state.prevVerticalY = input.verticalY;
  state.prevVerticalVel = verticalVel;
  state.landingImpulse *= Math.exp(-8.5 * dtClamped);

  // Impulso inercial alvo derivado da movimentação do corpo
  const accelPitchTarget =
    clamp(-localFwdAccel * 0.016, -0.34, 0.38) +
    clamp(-verticalVel * 0.075, -0.38, 0.42) +
    clamp(-verticalAccel * 0.0045, -0.18, 0.18) -
    state.landingImpulse * 0.55 -
    clamp(Math.abs(localFwdSpeed) * 0.012, 0, 0.14);

  // Curvas e aceleração lateral geram atraso físico lateral proporcional ao turnRate e velocidade
  const speedWeight = clamp(0.35 + input.speedNorm * 0.85, 0.25, 1.5);
  const turnYawTarget =
    clamp(input.turnRate * 0.42 * speedWeight, -0.58, 0.58) +
    clamp(-localLatAccel * 0.015, -0.32, 0.32);

  // Excitação sutil durante o galope/corrida (em Idle o movimento vem da animação-base)
  const gallopPresence = smoothstep(0.35, 0.9, input.speedNorm);
  const gallopExcitePitch =
    Math.sin(input.elapsed * (5.2 + input.speedNorm * 5.8)) *
    clamp(input.speedNorm * 0.06, 0, 0.09) *
    gallopPresence;

  // Taxa angular da animação-base para adicionar atraso elástico suave sem conflito de fases
  const basePitchRates: [number, number, number] = [0, 0, 0];
  const baseYawRates: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    basePitchRates[i] = clamp((curBasePitch[i] - state.prevBasePitch[i]) / dtClamped, -5.5, 5.5);
    baseYawRates[i] = clamp((curBaseYaw[i] - state.prevBaseYaw[i]) / dtClamped, -5.5, 5.5);
    state.prevBasePitch[i] = curBasePitch[i];
    state.prevBaseYaw[i] = curBaseYaw[i];
  }

  // Sub-passos para estabilidade numérica independente de FPS
  const subSteps = dtClamped > 1 / 65 ? 2 : 1;
  const h = dtClamped / subSteps;
  const moveGravityWeight = clamp(0.32 + input.speedNorm * 0.68, 0.32, 1.0);
  const elasticLagScale = 0.65 + 0.45 * cfg.elasticity;

  for (let step = 0; step < subSteps; step++) {
    for (let i = 0; i < 3; i++) {
      const stiffness = cfg.stiffness * SEG_STIFFNESS_MULT[i];
      const damping = cfg.damping * SEG_DAMPING_MULT[i];
      const inertia = SEG_INERTIA_MULT[i];

      // Acoplamento elástico em cadeia (filho herda atraso e rebote do segmento pai)
      const parentPitchFollow =
        i > 0
          ? state.pitchOffsets[i - 1] * 0.34 * cfg.elasticity -
            state.pitchVels[i - 1] * 0.018 * cfg.elasticity
          : 0;
      const parentYawFollow =
        i > 0
          ? state.yawOffsets[i - 1] * 0.38 * cfg.elasticity -
            state.yawVels[i - 1] * 0.02 * cfg.elasticity
          : 0;

      // Atraso elástico natural em relação à animação-base (dá elasticidade sem gerar ruído)
      const baseLagPitch = -basePitchRates[i] * SEG_BASE_LAG_MULT[i] * elasticLagScale;
      const baseLagYaw = -baseYawRates[i] * SEG_BASE_LAG_MULT[i] * elasticLagScale;

      const gravitySag = -cfg.gravity * SEG_GRAVITY_MULT[i] * moveGravityWeight;
      const targetPitch =
        accelPitchTarget * inertia +
        parentPitchFollow +
        baseLagPitch +
        gallopExcitePitch * inertia +
        gravitySag;
      const targetYaw = turnYawTarget * inertia + parentYawFollow + baseLagYaw;

      const springForcePitch = (targetPitch - state.pitchOffsets[i]) * stiffness;
      const springForceYaw = (targetYaw - state.yawOffsets[i]) * stiffness;

      state.pitchVels[i] += (springForcePitch - state.pitchVels[i] * damping) * h;
      state.yawVels[i] += (springForceYaw - state.yawVels[i] * damping) * h;

      state.pitchVels[i] = clamp(state.pitchVels[i], -14, 14);
      state.yawVels[i] = clamp(state.yawVels[i], -14, 14);

      state.pitchOffsets[i] = clamp(state.pitchOffsets[i] + state.pitchVels[i] * h, -0.75, 0.75);
      state.yawOffsets[i] = clamp(state.yawOffsets[i] + state.yawVels[i] * h, -0.82, 0.82);
    }
  }

  return applyTailConstraints(state, input.basePose, cfg.intensity);
}

function applyTailConstraints(
  state: TigerTailPhysicsState,
  basePose: TigerTailStepInput['basePose'],
  intensity: number,
): TigerTailResolvedAngles {
  const k = clamp(intensity, 0, 2);

  let baseX = clamp(
    basePose.baseX + state.pitchOffsets[0] * k,
    PITCH_BOUNDS[0][0],
    PITCH_BOUNDS[0][1],
  );
  const baseY = clamp(
    basePose.baseY + state.yawOffsets[0] * k,
    YAW_BOUNDS[0][0],
    YAW_BOUNDS[0][1],
  );

  let midX = clamp(
    basePose.midX + state.pitchOffsets[1] * k,
    PITCH_BOUNDS[1][0],
    PITCH_BOUNDS[1][1],
  );
  let midY = clamp(
    basePose.midY + state.yawOffsets[1] * k,
    YAW_BOUNDS[1][0],
    YAW_BOUNDS[1][1],
  );

  let tipX = clamp(
    basePose.tipX + state.pitchOffsets[2] * k,
    PITCH_BOUNDS[2][0],
    PITCH_BOUNDS[2][1],
  );
  let tipY = clamp(
    basePose.tipY + state.yawOffsets[2] * k,
    YAW_BOUNDS[2][0],
    YAW_BOUNDS[2][1],
  );

  // Auto-colisão com dorso/quadril do tigre: impede que segmentos dobrem para frente sobre a pélvis
  const cumulativePitch = baseX + midX;
  if (cumulativePitch > 0.92) {
    midX -= cumulativePitch - 0.92;
  }
  const fullPitch = baseX + midX + tipX;
  if (fullPitch > 1.25) {
    tipX -= fullPitch - 1.25;
  }

  // Impede que a cauda enrole lateralmente para dentro do próprio corpo quando flexionada
  if (baseX > 0.35) {
    midY = clamp(midY, -0.55, 0.55);
    tipY = clamp(tipY, -0.62, 0.62);
  }

  return {
    baseX,
    baseY,
    midX,
    midY,
    tipX,
    tipY,
  };
}
