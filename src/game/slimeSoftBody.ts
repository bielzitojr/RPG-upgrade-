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
  { region: 'tips', restX: -0.42, restY: 0.04, restZ: 0.25, maxDispXZ: 0.1, maxDispY: 0.07, phaseOffset: 1.4 },
  { region: 'tips', restX: -0.28, restY: 0.04, restZ: -0.36, maxDispXZ: 0.1, maxDispY: 0.07, phaseOffset: 3.1 },
  { region: 'tips', restX: 0.34, restY: 0.04, restZ: -0.28, maxDispXZ: 0.1, maxDispY: 0.07, phaseOffset: 4.5 },
  { region: 'tips', restX: 0.4, restY: 0.04, restZ: 0.16, maxDispXZ: 0.1, maxDispY: 0.07, phaseOffset: 5.8 },
];

const SLIME_REST_POS_GLSL = SLIME_NODE_SPECS.map((s, idx) => {
  const sigma2 = idx === 0 ? 0.088 : s.region === 'lobes' ? 0.05 : 0.056;
  return `vec4(${s.restX.toFixed(4)}, ${s.restY.toFixed(4)}, ${s.restZ.toFixed(4)}, ${sigma2.toFixed(4)})`;
}).join(',\n  ');

/**
 * Código GLSL compartilhado entre o shader PBR do Slime e o passo de Object-ID
 * do ProPixelizer, garantindo que silhueta, profundidade e contorno acompanhem
 * exatamente a deformação gelatinosa sem rasgos em triângulos double-sided.
 */
export const SLIME_SOFT_BODY_GLSL_COMMON = /* glsl */ `
uniform vec4 uSlimeNodes[${SLIME_NODE_COUNT}];
uniform vec4 uSlimeBody;
uniform vec4 uSlimeWave;
uniform vec4 uSlimeFlow;

const vec4 SLIME_NODE_REST[${SLIME_NODE_COUNT}] = vec4[${SLIME_NODE_COUNT}](
  ${SLIME_REST_POS_GLSL}
);

vec3 deformSlimeSoftBodyVertex(vec3 p, vec3 nrm) {
  float h = clamp(p.y / 0.505, 0.0, 1.0);
  float baseWeight = 1.0 - smoothstep(0.0, 0.16, h);
  float topWeight = smoothstep(0.06, 0.72, h);

  // Garante direção normal consistentemente voltada para fora mesmo em malhas double-sided
  vec3 outDir = normalize(p - vec3(0.0, 0.16, 0.0) + vec3(0.0, 0.0001, 0.0));
  vec3 safeNrm = dot(nrm, outDir) < 0.0 ? -nrm : nrm;

  float tensionNorm = clamp((uSlimeWave.w - 0.3) / 1.5, 0.0, 1.0);
  float sigmaScale = mix(0.84, 1.36, tensionNorm);

  vec3 nodeDisp = vec3(0.0);
  float nodeSwell = 0.0;
  float wSum = 0.0;

  for (int i = 0; i < ${SLIME_NODE_COUNT}; i++) {
    vec4 spec = SLIME_NODE_REST[i];
    vec3 delta = p - spec.xyz;
    float d2 = dot(delta, delta);
    float w = exp(-d2 / (spec.w * sigmaScale));
    nodeDisp += uSlimeNodes[i].xyz * w;
    nodeSwell += uSlimeNodes[i].w * w;
    wSum += w;
  }

  float invW = 1.0 / max(0.0001, wSum);
  float blendWeight = clamp(wSum * 1.15, 0.0, 1.0);
  nodeDisp *= invW * blendWeight;
  nodeSwell *= invW * blendWeight;

  float rLen = length(p.xz);
  vec2 rDir = rLen > 0.001 ? p.xz / rLen : vec2(0.0);

  vec3 outPos = p;
  float squashY = uSlimeBody.x;
  float squashXZ = uSlimeBody.y;
  float shearX = uSlimeBody.z;
  float shearZ = uSlimeBody.w;
  float deathMelt = uSlimeFlow.z;
  float baseSpread = uSlimeFlow.w;

  // Compensa a saia naturalmente larga do modelo 3D e aplica contração na subida / expansão contida na queda e pouso
  float baseFactor = baseWeight * 0.92;
  float naturalBaseTuck = mix(1.0, 0.86, baseWeight * 0.8);
  float xzScale = naturalBaseTuck * mix(squashXZ, squashXZ * (1.0 + baseSpread), baseFactor)
    + deathMelt * 0.08 * (1.0 - 0.35 * h);
  xzScale = max(0.44, xzScale);
  outPos.xz *= xzScale;
  outPos.y *= squashY;

  // Ao contrair na subida, recolhe suavemente a saia basal para cima
  float tipLift = max(0.0, -baseSpread) * baseWeight * 0.085 * (1.0 - deathMelt);
  outPos.y += tipLift;

  outPos.xz += rDir * (nodeSwell * 0.16 * (1.0 - baseWeight * 0.55));
  outPos += safeNrm * (nodeSwell * 0.18);

  outPos.x += nodeDisp.x;
  outPos.z += nodeDisp.z;
  outPos.y += nodeDisp.y * (1.0 - deathMelt * 0.75);

  float shearCurve = pow(max(h, 0.0001), 1.15) * (1.0 - deathMelt * 0.8);
  outPos.x += shearX * shearCurve * 0.55;
  outPos.z += shearZ * shearCurve * 0.55;

  float t = uSlimeWave.x;
  float waveInt = uSlimeWave.y;
  float rippleAmp = uSlimeWave.z;
  float dripAmt = uSlimeFlow.x;
  float travelAng = uSlimeFlow.y;

  float dirProj = p.x * sin(travelAng) + p.z * cos(travelAng);
  float w1 = sin(p.y * 13.0 - t * 4.4 + dirProj * 5.0);
  float w2 = cos(p.x * 11.0 + p.z * 9.5 + t * 3.1 - p.y * 6.0);
  float w3 = sin(p.x * 9.0 - t * 2.3) * cos(p.z * 9.0 + t * 1.9);
  float waveSum = (w1 * 0.5 + w2 * 0.3 + w3 * 0.2) * rippleAmp * (0.28 + 0.72 * topWeight);
  outPos += safeNrm * waveSum;
  outPos.xz += rDir * (sin(p.y * 11.0 - t * 3.9) * rippleAmp * 0.45 * (0.3 + 0.7 * h));

  float overhang = smoothstep(-0.05, -0.55, safeNrm.y) * smoothstep(0.05, 0.22, p.y);
  float dripCycle = 0.5 + 0.5 * sin(t * 1.45 + p.x * 6.5 - p.z * 5.5);
  outPos.y -= overhang * dripAmt * (0.55 + 0.65 * dripCycle) * (1.0 - deathMelt);
  outPos.xz += rDir * (overhang * dripAmt * 0.35 * dripCycle * waveInt);

  if (outPos.y < 0.002) {
    float pen = 0.002 - outPos.y;
    outPos.y = 0.002;
    outPos.xz += rDir * min(0.08, pen * 0.65);
  }
  return outPos;
}
`;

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

export type SlimeAttackPhase = 'none' | 'windup' | 'lunge' | 'impact' | 'recover';

export interface SlimeMoveCyclePose {
  hopY: number;
  strideZOffset: number;
  pitchX: number;
  rollZ: number;
  prepCompression: number;
  isAirborne: boolean;
  shouldTriggerLandingImpact: boolean;
  virtualSpeedMultiplier: number;
}

export interface SlimeAttackCyclePose {
  phase: SlimeAttackPhase;
  phaseProgress: number;
  hopY: number;
  lungeZ: number;
  pitchX: number;
  rollZ: number;
  prepCompression: number;
  isAirborne: boolean;
  shouldTriggerImpact: boolean;
}

/**
 * Avalia um ciclo completo de locomoção do slime (antecipação -> impulso/salto -> pouso viscoso)
 * mantendo resposta contínua entre caminhada rastejante e saltos elásticos.
 */
export function evaluateSlimeMoveCycle(
  totalPhase: number,
  speedFactor: number,
): SlimeMoveCyclePose {
  const moveWeight = smoothstep(0.08, 0.25, speedFactor);
  if (moveWeight <= 0.001) {
    return {
      hopY: 0,
      strideZOffset: 0,
      pitchX: 0,
      rollZ: 0,
      prepCompression: 0,
      isAirborne: false,
      shouldTriggerLandingImpact: false,
      virtualSpeedMultiplier: 1,
    };
  }

  const runBlend = smoothstep(0.42, 0.9, speedFactor);
  const safePhase = Number.isFinite(totalPhase) ? Math.max(0, totalPhase) : 0;
  const cycleIndex = Math.floor(safePhase);
  const p = safePhase - cycleIndex;
  const sideSign = cycleIndex % 2 === 0 ? 1 : -1;

  let hopY = 0;
  let strideZOffset = 0;
  let pitchX = 0;
  let rollZ = 0;
  let prepCompression = 0;
  let shouldTriggerLandingImpact = false;
  let virtualSpeedMultiplier = 1;

  if (p < 0.22) {
    // Fase 1: Antecipação / Compressão acumulando impulso
    const u = p / 0.22;
    const coil = Math.sin(u * Math.PI * 0.72);
    prepCompression = coil * lerp(0.32, 0.82, runBlend) * moveWeight;
    strideZOffset = -0.055 * coil * lerp(0.45, 1.0, runBlend) * moveWeight;
    pitchX = -0.075 * coil * lerp(0.5, 1.0, runBlend) * moveWeight;
    rollZ = sideSign * 0.025 * Math.sin(u * Math.PI) * moveWeight;
    virtualSpeedMultiplier = lerp(0.88, 0.44, coil * runBlend);
  } else if (p < 0.78) {
    // Fase 2: Impulso aéreo / Salto parabólico com inclinação balística
    const airT = (p - 0.22) / 0.56;
    const arc = Math.sin(airT * Math.PI);
    const hopShape = Math.pow(arc, lerp(0.92, 0.74, runBlend));
    const maxHop = lerp(
      0.11,
      0.4 * clamp(speedFactor, 0.55, 1.25),
      runBlend,
    );
    hopY = hopShape * maxHop * moveWeight;
    // Solta o restante da pré-compressão suavemente logo após a decolagem
    prepCompression =
      airT < 0.14
        ? (1 - airT / 0.14) * lerp(0.2, 0.55, runBlend) * moveWeight
        : 0;
    strideZOffset =
      Math.sin(airT * Math.PI) * lerp(0.045, 0.13, runBlend) * moveWeight;
    pitchX =
      (0.14 * Math.sin(airT * Math.PI) +
        0.08 * Math.sin((airT - 0.28) * Math.PI)) *
      lerp(0.55, 1.0, runBlend) *
      moveWeight;
    rollZ = sideSign * arc * 0.055 * moveWeight;
    virtualSpeedMultiplier = lerp(1.12, 1.48, runBlend);
  } else {
    // Fase 3: Aterrissagem viscosa + deslize de recuperação
    const landT = (p - 0.78) / 0.22;
    shouldTriggerLandingImpact = true;
    prepCompression =
      Math.sin(landT * Math.PI) * 0.24 * lerp(0.35, 1.0, runBlend) * moveWeight;
    strideZOffset = (1 - smoothstep(0, 1, landT)) * 0.03 * moveWeight;
    pitchX = 0.055 * (1 - landT) * lerp(0.5, 1.0, runBlend) * moveWeight;
    rollZ = -sideSign * Math.sin(landT * Math.PI) * 0.025 * moveWeight;
    virtualSpeedMultiplier = lerp(0.92, 0.58, runBlend);
  }

  return {
    hopY,
    strideZOffset,
    pitchX,
    rollZ,
    prepCompression,
    isAirborne: hopY > 0.035,
    shouldTriggerLandingImpact,
    virtualSpeedMultiplier,
  };
}

/**
 * Avalia um ciclo completo do bote ofensivo do slime:
 * preparo em estilingue -> bote aéreo projetado -> impacto frontal -> retorno elástico.
 */
export function evaluateSlimeAttackCycle(
  progress: number,
): SlimeAttackCyclePose {
  const p = clamp(progress, 0, 1);

  if (p < 0.28) {
    const u = p / 0.28;
    const ease = Math.sin(u * Math.PI * 0.5);
    return {
      phase: 'windup',
      phaseProgress: u,
      hopY: 0,
      lungeZ: -0.22 * ease,
      pitchX: -0.21 * ease,
      rollZ: Math.sin(u * Math.PI * 2) * 0.04,
      prepCompression: 0.92 * ease,
      isAirborne: false,
      shouldTriggerImpact: false,
    };
  }

  if (p < 0.58) {
    const u = (p - 0.28) / 0.3;
    const arc = Math.sin(u * Math.PI);
    const hopY = arc * 0.43;
    return {
      phase: 'lunge',
      phaseProgress: u,
      hopY,
      lungeZ: lerp(-0.22, 0.68, smoothstep(0, 0.85, u)),
      pitchX: lerp(-0.21, 0.28, smoothstep(0, 0.75, u)),
      rollZ: 0,
      prepCompression: u < 0.18 ? (1 - u / 0.18) * 0.45 : 0,
      isAirborne: hopY > 0.035,
      shouldTriggerImpact: false,
    };
  }

  if (p < 0.78) {
    const u = (p - 0.58) / 0.2;
    return {
      phase: 'impact',
      phaseProgress: u,
      hopY: 0,
      lungeZ: lerp(0.68, 0.32, smoothstep(0, 1, u)),
      pitchX: lerp(0.28, 0.03, smoothstep(0, 1, u)),
      rollZ: 0,
      prepCompression: Math.sin(u * Math.PI) * 0.35,
      isAirborne: false,
      shouldTriggerImpact: true,
    };
  }

  const u = (p - 0.78) / 0.22;
  const reboundHop = Math.sin(u * Math.PI) * 0.045;
  return {
    phase: 'recover',
    phaseProgress: u,
    hopY: reboundHop,
    lungeZ: lerp(0.32, 0, smoothstep(0, 1, u)),
    pitchX: lerp(0.03, 0, u) - Math.sin(u * Math.PI) * 0.05,
    rollZ: 0,
    prepCompression: 0,
    isAirborne: false,
    shouldTriggerImpact: false,
  };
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
  /** Compressão preparatória (0..1) antes de saltar ou atacar */
  prepCompression?: number;
  /** Fase atual do bote ofensivo */
  attackPhase?: SlimeAttackPhase;
  /** Progresso normalizado (0..1) dentro da fase atual do ataque */
  attackProgress?: number;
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
      -state.prevVerticalVel * 0.16,
      (input.externalImpact ?? 0) * 0.65,
    );
    const scaledImpact = impactForce * g.impactIntensity;
    state.landingImpulse = clamp(
      state.landingImpulse + scaledImpact,
      0,
      0.85,
    );
    state.squashYVel = clamp(
      state.squashYVel - scaledImpact * 2.35 * cfg.regions.base.impactIntensity,
      -7,
      7,
    );
  }
  state.prevVerticalY = input.verticalY;
  state.prevVerticalVel = verticalVel;
  state.landingImpulse *= Math.exp(-5.2 * dt);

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

  const attackPhase: SlimeAttackPhase = input.attackPhase ?? 'none';
  const attackProg = clamp(input.attackProgress ?? 0, 0, 1);
  const prepCompression = clamp(input.prepCompression ?? 0, 0, 1);

  const cycleBlend =
    attackPhase !== 'none' ? 0 : 1 - prepCompression * 0.85;
  const idleBreathY =
    (Math.sin(t * 2.5) * 0.055 + Math.sin(t * 1.37 + 0.8) * 0.028) *
    wIdle *
    cycleBlend *
    g.oscillationIntensity;
  const walkCompress =
    Math.sin(t * 6.4) * 0.075 * wWalk * cycleBlend * g.oscillationIntensity;
  const runSquash =
    (-0.04 + Math.sin(t * 9.8) * 0.075) *
    wRun *
    cycleBlend *
    g.oscillationIntensity;
  const airStretchY =
    airborneFactor > 0 || Math.abs(verticalVel) > 0.18
      ? verticalVel >= 0
        ? clamp(verticalVel * 0.11, 0, 0.28) + clamp(verticalAccel * 0.004, -0.05, 0.08)
        : clamp(verticalVel * 0.03, -0.08, 0)
      : 0;
  const impactSquashY =
    -state.landingImpulse * 0.28 * baseReg.impactIntensity;
  const prepSquashY = -prepCompression * 0.3 * (1 - deathMelt);
  const attackStretchY =
    attackPhase === 'lunge'
      ? 0.18 * Math.sin(attackProg * Math.PI)
      : attackPhase === 'impact'
        ? -0.15 * (1 - attackProg)
        : 0;
  const gravitySagY =
    -clamp((g.gravity - 1.0) * 0.06, -0.05, 0.11);

  const targetSquashY = clamp(
    lerp(
      1.0 +
        idleBreathY +
        walkCompress +
        runSquash +
        airStretchY +
        impactSquashY +
        prepSquashY +
        attackStretchY +
        gravitySagY,
      0.14,
      deathMelt,
    ),
    0.12,
    1.42,
  );

  // Parte de baixo encolhe ao subir no salto e expande de forma bem contida ao cair e pousar
  const riseShrink =
    verticalVel > 0.12
      ? clamp(verticalVel * 0.22, 0, 0.38)
      : airborneFactor > 0 && verticalVel >= -0.12
        ? 0.16
        : 0;
  const lungeShrink =
    attackPhase === 'lunge' ? 0.18 * Math.sin(attackProg * Math.PI) : 0;
  const fallExpand =
    airborneFactor > 0 && verticalVel < -0.15
      ? clamp(-verticalVel * 0.06, 0, 0.07)
      : 0;
  const landExpand =
    state.landingImpulse * 0.11 * g.impactIntensity * baseReg.impactIntensity;
  const prepExpand = prepCompression * 0.045 * (1 - deathMelt);
  const targetBaseSpread = clamp(
    lerp(
      -riseShrink - lungeShrink + fallExpand + landExpand + prepExpand + wRun * 0.012,
      0.16,
      deathMelt,
    ),
    -0.42,
    0.16,
  );

  const accelScale = g.accelSensitivity * 0.022;
  const attackShearZ =
    attackPhase === 'windup'
      ? -0.18 * attackProg
      : attackPhase === 'lunge'
        ? 0.28 * Math.sin(attackProg * Math.PI * 0.88)
        : attackPhase === 'impact'
          ? 0.16 * (1 - attackProg)
          : attackPhase === 'recover'
            ? -0.07 * Math.sin(attackProg * Math.PI)
            : 0;
  const prepShearZ = attackPhase === 'none' ? -0.08 * prepCompression : 0;
  const attackInertialAtten =
    attackPhase === 'windup' || attackPhase === 'lunge'
      ? 0.08
      : attackPhase !== 'none'
        ? 0.3
        : 1.0;
  const targetShearZ = clamp(
    (-localFwdAccel * accelScale * crownReg.accelSensitivity -
      localFwdSpeed * 0.022 * g.accelSensitivity * (1 + 0.35 * wRun) +
      state.stopImpulse * 0.18) *
      attackInertialAtten +
      Math.sin(t * 1.15) * 0.022 * wIdle * cycleBlend * g.oscillationIntensity +
      attackShearZ +
      prepShearZ,
    -0.32,
    0.32,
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
    const isActionActive = prepCompression > 0.05 || attackPhase !== 'none';
    const bodyStiff =
      (globalStiff *
        (0.78 + 0.32 * crownReg.stiffness) *
        (isActionActive ? 2.4 : 1.0)) /
      Math.max(0.35, g.elasticity * 0.6 + 0.4);
    const bodyDamp =
      globalDamp * crownReg.damping * (isActionActive ? 1.45 : 1.0);
    state.squashYVel += ((targetSquashY - state.squashY) * bodyStiff - state.squashYVel * bodyDamp) * h;
    state.squashY = clamp(state.squashY + state.squashYVel * h, 0.1, 1.45);

    const isMovingVertically = airborneFactor > 0 || Math.abs(verticalVel) > 0.2;
    const baseSpreadStiff =
      globalStiff * (isMovingVertically ? 4.2 : 1.75) * baseReg.recoverySpeed;
    const baseSpreadDamp =
      globalDamp * (isMovingVertically ? 1.85 : 1.15) * baseReg.damping;
    state.baseSpreadVel +=
      ((targetBaseSpread - state.baseSpread) * baseSpreadStiff -
        state.baseSpreadVel * baseSpreadDamp) *
      h;
    state.baseSpread = clamp(state.baseSpread + state.baseSpreadVel * h, -0.42, 0.18);

    state.shearXVel += ((targetShearX - state.shearX) * bodyStiff - state.shearXVel * bodyDamp) * h;
    state.shearZVel += ((targetShearZ - state.shearZ) * bodyStiff - state.shearZVel * bodyDamp) * h;
    state.shearX = clamp(state.shearX + state.shearXVel * h, -0.34, 0.34);
    state.shearZ = clamp(state.shearZ + state.shearZVel * h, -0.34, 0.34);

    // Conservação de volume contida na horizontal para a base não exagerar no splash
    const rawXZ = 1 / Math.sqrt(Math.max(0.36, state.squashY));
    const maxXZ = lerp(1.07, 1.14, deathMelt);
    state.squashXZ = clamp(lerp(1.0, rawXZ, clamp(0.24 + 0.12 * g.elasticity, 0.15, 0.42)), 0.84, maxXZ);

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
        // Cúpula oscila com respiração, recua na preparação e projeta para a frente no bote
        targetDx += Math.sin(t * 1.85 + 0.4) * 0.026 * effOsc;
        targetDz +=
          Math.cos(t * 1.52 + 1.1) * 0.024 * effOsc +
          (attackPhase === 'windup'
            ? -0.07 * attackProg
            : attackPhase === 'lunge'
              ? 0.095 * Math.sin(attackProg * Math.PI)
              : attackPhase === 'impact'
                ? 0.055 * (1 - attackProg)
                : -0.045 * prepCompression);
        targetDy +=
          (Math.sin(t * 2.55) * 0.025 * effOsc +
            clamp(verticalVel * 0.038, -0.08, 0.12) -
            state.landingImpulse * 0.11 * effImpact -
            prepCompression * 0.075 +
            (attackPhase === 'lunge' ? 0.055 * Math.sin(attackProg * Math.PI) : 0) -
            0.016 * (effGrav - 1.0)) *
          (1 - deathMelt);
        targetSwell =
          Math.sin(t * 2.2) * 0.04 * effOsc +
          (attackPhase === 'lunge' ? 0.035 : 0);
      } else if (spec.region === 'lobes') {
        // Lóbulos pendentes escorrem, acompanham ritmo de marcha e balançam no impacto do bote
        const lobeSway = Math.sin(t * (1.9 + speedNorm * 3.1) + spec.phaseOffset);
        const lobeCross = Math.cos(t * (1.45 + speedNorm * 2.4) + spec.phaseOffset * 0.7);
        const crawlPulse =
          airborneFactor === 0 && speedNorm > 0.08
            ? Math.sin(t * 7.2 - spec.restZ * 5.0) * 0.018 * Math.min(1, speedNorm)
            : 0;
        const attackLobeFlare =
          attackPhase === 'impact'
            ? (1 - attackProg) * 0.04
            : attackPhase === 'windup'
              ? attackProg * 0.02
              : 0;
        targetDx +=
          (dirX * (0.026 * meltDroop + attackLobeFlare + prepCompression * 0.022) +
            lobeCross * 0.028 * (1 + wRun * 0.65)) *
          effOsc;
        targetDz +=
          (dirZ * (0.026 * meltDroop + attackLobeFlare + prepCompression * 0.022) +
            crawlPulse +
            (attackPhase === 'lunge' ? -0.03 * Math.sin(attackProg * Math.PI) : 0) +
            lobeSway * 0.028 * (1 + wRun * 0.65)) *
          effOsc;
        targetDy +=
          (-0.028 * effGrav * (0.35 + 0.65 * meltDroop) +
            Math.sin(t * 2.8 + spec.phaseOffset) * 0.022 * effOsc -
            verticalVel * 0.026 -
            prepCompression * 0.04 -
            state.landingImpulse * 0.075 * effImpact) *
          (1 - deathMelt);
        // Protuberância cresce ao escorrer e reabsorve ao retrair
        targetSwell =
          (meltDroop * 0.075 - 0.025) * effOsc +
          state.landingImpulse * 0.08 * effImpact +
          (attackPhase === 'impact' ? 0.03 * (1 - attackProg) : 0);
      } else {
        // Extensões / pontas basais encolhem ao subir/botes, ondulam no rastejo e expandem suavemente no pouso
        const tipWave = Math.sin(t * (1.65 + speedNorm * 3.4) + spec.phaseOffset);
        const isTrailing = dirZ * localFwdSpeed < 0;
        const runStretch = isTrailing ? wRun * 0.018 : wWalk * 0.008;
        const crawlWave =
          airborneFactor === 0 && speedNorm > 0.08
            ? Math.sin(t * 7.2 - spec.restZ * 5.0) * 0.018 * Math.min(1, speedNorm)
            : 0;
        const riseTipPull =
          verticalVel > 0.12
            ? -clamp(verticalVel * 0.036, 0, 0.068)
            : airborneFactor > 0 && verticalVel >= -0.12
              ? -0.025
              : 0;
        const lungeTipPull =
          attackPhase === 'lunge' ? -0.045 * Math.sin(attackProg * Math.PI) : 0;
        const fallTipSpread =
          airborneFactor > 0 && verticalVel < -0.15
            ? clamp(-verticalVel * 0.008, 0, 0.014)
            : 0;
        const radialCreep =
          (meltDroop * 0.01 * (0.6 + 0.4 * effGrav) +
            tipWave * 0.01 +
            runStretch +
            riseTipPull +
            lungeTipPull +
            fallTipSpread +
            state.landingImpulse * 0.022 * effImpact) *
          (0.6 + 0.4 * effOsc);
        targetDx += dirX * radialCreep - dirZ * tipWave * 0.014 * effOsc;
        targetDz += dirZ * radialCreep + dirX * tipWave * 0.014 * effOsc + crawlWave;
        targetDy +=
          (0.012 * Math.max(0, -tipWave) * effOsc -
            0.008 * effGrav * meltDroop -
            verticalVel * 0.018) *
          (1 - deathMelt);
        targetSwell = (meltDroop * 0.026 - 0.01) * effOsc;
      }

      if (deathMelt > 0.01) {
        targetDx += dirX * 0.028 * deathMelt;
        targetDz += dirZ * 0.028 * deathMelt;
        targetDy -= 0.045 * deathMelt;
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
