import { traceSegmentTransmission } from './pvaGeometry';
import {
  PvaConcealmentZone,
  PvaEnvironmentState,
  PvaLightSource,
  PvaObstacle,
  PvaWorldObject,
  SpeciesVisionProfile,
} from './pvaTypes';

export const DEFAULT_PVA_ENVIRONMENT: PvaEnvironmentState = {
  dayPhase: 'day',
  ambientLight: 0.92,
  fogDensity: 0.04,
  rainIntensity: 0,
};

export const PVA_ENVIRONMENT_PRESETS: Record<
  PvaEnvironmentState['dayPhase'],
  PvaEnvironmentState
> = {
  day: {
    dayPhase: 'day',
    ambientLight: 0.92,
    fogDensity: 0.04,
    rainIntensity: 0,
  },
  dusk: {
    dayPhase: 'dusk',
    ambientLight: 0.44,
    fogDensity: 0.14,
    rainIntensity: 0.1,
  },
  night: {
    dayPhase: 'night',
    ambientLight: 0.08,
    fogDensity: 0.18,
    rainIntensity: 0,
  },
  storm: {
    dayPhase: 'storm',
    ambientLight: 0.2,
    fogDensity: 0.45,
    rainIntensity: 0.85,
  },
};

/**
 * Calcula a iluminação real incidente SOBRE O ALVO (não apenas se existe uma luz no mapa).
 * Considera luz ambiente dinâmica, atenuação por distância de fontes próximas e bloqueio por obstáculos opacos.
 */
export function computeEffectiveTargetLighting(
  target: PvaWorldObject,
  env: PvaEnvironmentState,
  lights: readonly PvaLightSource[],
  obstacles: readonly PvaObstacle[],
): number {
  const targetMidY = target.y + target.height * 0.52;
  let totalLight =
    env.ambientLight * (1 - Math.min(0.35, env.fogDensity * 0.35));

  for (let i = 0; i < lights.length; i++) {
    const light = lights[i];
    if (!light.active || light.intensity <= 0 || light.radius <= 0) continue;

    const dx = target.x - light.x;
    const dy = targetMidY - light.y;
    const dz = target.z - light.z;
    const distSq = dx * dx + dy * dy + dz * dz;
    const rSq = light.radius * light.radius;
    if (distSq >= rSq) continue;

    const dist = Math.sqrt(distSq);
    if (light.castOcclusion && dist > 0.25) {
      const hit = traceSegmentTransmission(
        light.x,
        light.y,
        light.z,
        target.x,
        targetMidY,
        target.z,
        obstacles,
      );
      if (hit.transmission <= 0.05) {
        continue;
      }
      const norm = 1 - dist / light.radius;
      totalLight += light.intensity * norm * norm * hit.transmission;
    } else {
      const norm = 1 - dist / light.radius;
      totalLight += light.intensity * norm * norm;
    }
  }

  // Luminosidade própria do alvo (ex.: orbe brilhante, tocha, cristal arcano) o torna visível mesmo no escuro
  totalLight += target.luminosity * 0.85;

  return Math.max(0.02, Math.min(1.5, totalLight));
}

/**
 * Converte iluminação efetiva no alvo em capacidade visual conforme a sensibilidade noturna da espécie.
 */
export function computeLightPerceptionFactor(
  effectiveLight: number,
  profile: SpeciesVisionProfile,
  targetLuminosity: number,
): number {
  const normalized = Math.min(1.15, effectiveLight);
  const exponent = Math.max(0.14, 1 - profile.lowLightSensitivity * 0.85);
  const curve = Math.pow(normalized, exponent);
  const scotopicFloor =
    profile.lowLightSensitivity >= 0.75
      ? profile.lowLightSensitivity * 0.88 * Math.min(1, 0.65 + effectiveLight * 5.0)
      : profile.lowLightSensitivity * 0.36 * Math.min(1, 0.35 + effectiveLight * 4.0);
  const combined = Math.max(curve, scotopicFloor);
  const beaconBonus = targetLuminosity * 0.45;
  return Math.max(0.04, Math.min(1.25, combined + beaconBonus));
}

/**
 * Avalia perda atmosférica (neblina, chuva, fumaça local) e camuflagem vs percepção da espécie.
 */
export function computeAtmosphericAndCamouflageFactor(
  distance: number,
  env: PvaEnvironmentState,
  target: PvaWorldObject,
  profile: SpeciesVisionProfile,
  concealmentZones: readonly PvaConcealmentZone[],
): number {
  // Neblina e chuva reduzem visibilidade com a distância (objetos muito luminosos atravessam mais longe)
  const lumPierce = Math.min(0.45, target.luminosity * 0.3);
  const effectiveFog = Math.max(0, env.fogDensity * (1 - lumPierce));
  const fogAtten = Math.exp(-effectiveFog * distance * 0.032);
  const rainAtten = 1 - env.rainIntensity * Math.min(0.42, distance * 0.011);

  // Fumaça local sobre a linha/posição do alvo
  let smokePenalty = 0;
  for (let i = 0; i < concealmentZones.length; i++) {
    const cz = concealmentZones[i];
    if (cz.smokeDensity <= 0) continue;
    const dx = target.x - cz.x;
    const dz = target.z - cz.z;
    if (dx * dx + dz * dz <= cz.radius * cz.radius) {
      smokePenalty = Math.max(smokePenalty, cz.smokeDensity * 0.65);
    }
  }

  // Camuflagem reduz contraste efetivo, mas movimento e acuidade reduzem camuflagem
  const speed = Math.hypot(target.vx, target.vy, target.vz);
  const motionBreaksCamo = Math.min(0.65, speed * 0.14);
  const effectiveCamo = Math.max(
    0,
    target.camouflage * (1 - profile.camouflagePiercing) * (1 - motionBreaksCamo),
  );
  const contrastFactor = Math.max(
    0.18,
    Math.min(1.35, target.contrast * (1 - effectiveCamo * 0.72)),
  );

  return Math.max(
    0.05,
    Math.min(1.35, fogAtten * rainAtten * (1 - smokePenalty) * contrastFactor),
  );
}
