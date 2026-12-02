import * as THREE from 'three';
import type { PvaDayPhase } from './pva/pvaTypes.ts';

export const DAY_CYCLE_DURATION_SEC = 240; // 4 minutos reais = 24h no mundo
export const DEFAULT_TIME_OF_DAY = 0.4; // 09:36 da manhã

export interface DayNightState {
  timeOfDay: number;
  hour: number;
  clockText: string;
  phaseLabel: 'Madrugada' | 'Amanhecer' | 'Dia' | 'Entardecer' | 'Noite';
  isNight: boolean;
  pvaDayPhase: PvaDayPhase;
  ambientLight: number;
  fogDensity: number;
  rainIntensity: number;
  skyColor: THREE.Color;
  fogColor: THREE.Color;
  keyColor: THREE.Color;
  keyIntensity: number;
  keyDirX: number;
  keyDirY: number;
  keyDirZ: number;
  hemiSkyColor: THREE.Color;
  hemiGroundColor: THREE.Color;
  hemiIntensity: number;
  rimColor: THREE.Color;
  rimIntensity: number;
  lampGlow: number;
  windowGlow: number;
  exposure: number;
}

interface Keyframe {
  t: number;
  skyHex: number;
  fogHex: number;
  fogDensity: number;
  keyHex: number;
  keyIntensity: number;
  sunX: number;
  sunY: number;
  sunZ: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  rimHex: number;
  rimIntensity: number;
  lampGlow: number;
  windowGlow: number;
  ambientLight: number;
  exposure: number;
}

const KEYFRAMES: readonly Keyframe[] = [
  // 00:00 Meia-noite (lua alta azulada, postes acesos)
  {
    t: 0.0,
    skyHex: 0x050915,
    fogHex: 0x070d1e,
    fogDensity: 0.0175,
    keyHex: 0x93c5fd,
    keyIntensity: 0.36,
    sunX: -14,
    sunY: 22,
    sunZ: -12,
    hemiSkyHex: 0x1e3a8a,
    hemiGroundHex: 0x090d16,
    hemiIntensity: 0.24,
    rimHex: 0x38bdf8,
    rimIntensity: 0.32,
    lampGlow: 1.85,
    windowGlow: 1.75,
    ambientLight: 0.14,
    exposure: 0.94,
  },
  // 04:30 Fim da madrugada
  {
    t: 0.1875,
    skyHex: 0x090f22,
    fogHex: 0x0d152c,
    fogDensity: 0.0165,
    keyHex: 0x93c5fd,
    keyIntensity: 0.38,
    sunX: -18,
    sunY: 16,
    sunZ: -6,
    hemiSkyHex: 0x312e81,
    hemiGroundHex: 0x0f172a,
    hemiIntensity: 0.26,
    rimHex: 0x60a5fa,
    rimIntensity: 0.34,
    lampGlow: 1.75,
    windowGlow: 1.65,
    ambientLight: 0.18,
    exposure: 0.95,
  },
  // 06:00 Amanhecer dourado-rosado
  {
    t: 0.25,
    skyHex: 0x3b2c4a,
    fogHex: 0x4c364f,
    fogDensity: 0.014,
    keyHex: 0xfdba74,
    keyIntensity: 1.05,
    sunX: 24,
    sunY: 11,
    sunZ: 12,
    hemiSkyHex: 0xfb923c,
    hemiGroundHex: 0x1e293b,
    hemiIntensity: 0.48,
    rimHex: 0xf472b6,
    rimIntensity: 0.44,
    lampGlow: 0.95,
    windowGlow: 1.05,
    ambientLight: 0.56,
    exposure: 1.02,
  },
  // 08:30 Manhã clara
  {
    t: 0.354,
    skyHex: 0x16294a,
    fogHex: 0x182b4b,
    fogDensity: 0.0112,
    keyHex: 0xfff1d6,
    keyIntensity: 1.72,
    sunX: 18,
    sunY: 23,
    sunZ: 16,
    hemiSkyHex: 0x93c5fd,
    hemiGroundHex: 0x1e293b,
    hemiIntensity: 0.68,
    rimHex: 0x60a5fa,
    rimIntensity: 0.52,
    lampGlow: 0.28,
    windowGlow: 0.45,
    ambientLight: 0.9,
    exposure: 1.06,
  },
  // 12:30 Meio-dia radiante
  {
    t: 0.52,
    skyHex: 0x1c355e,
    fogHex: 0x1e365c,
    fogDensity: 0.0102,
    keyHex: 0xfff7e6,
    keyIntensity: 1.92,
    sunX: 10,
    sunY: 28,
    sunZ: 16,
    hemiSkyHex: 0xbae6fd,
    hemiGroundHex: 0x243044,
    hemiIntensity: 0.76,
    rimHex: 0x7dd3fc,
    rimIntensity: 0.56,
    lampGlow: 0.18,
    windowGlow: 0.35,
    ambientLight: 0.98,
    exposure: 1.08,
  },
  // 17:15 Tarde dourada
  {
    t: 0.718,
    skyHex: 0x1e2e4f,
    fogHex: 0x243150,
    fogDensity: 0.0115,
    keyHex: 0xfde68a,
    keyIntensity: 1.55,
    sunX: -14,
    sunY: 20,
    sunZ: 18,
    hemiSkyHex: 0x93c5fd,
    hemiGroundHex: 0x1e293b,
    hemiIntensity: 0.62,
    rimHex: 0x60a5fa,
    rimIntensity: 0.48,
    lampGlow: 0.45,
    windowGlow: 0.65,
    ambientLight: 0.82,
    exposure: 1.05,
  },
  // 18:45 Entardecer / Crepúsculo
  {
    t: 0.781,
    skyHex: 0x2f1e3d,
    fogHex: 0x382344,
    fogDensity: 0.0148,
    keyHex: 0xfb923c,
    keyIntensity: 0.96,
    sunX: -24,
    sunY: 11,
    sunZ: 14,
    hemiSkyHex: 0xf59e0b,
    hemiGroundHex: 0x171a2b,
    hemiIntensity: 0.44,
    rimHex: 0x818cf8,
    rimIntensity: 0.42,
    lampGlow: 1.35,
    windowGlow: 1.45,
    ambientLight: 0.46,
    exposure: 1.0,
  },
  // 20:15 Anoitecer
  {
    t: 0.844,
    skyHex: 0x091021,
    fogHex: 0x0b1326,
    fogDensity: 0.0172,
    keyHex: 0x93c5fd,
    keyIntensity: 0.4,
    sunX: -18,
    sunY: 18,
    sunZ: -10,
    hemiSkyHex: 0x1e3a8a,
    hemiGroundHex: 0x0b1120,
    hemiIntensity: 0.25,
    rimHex: 0x38bdf8,
    rimIntensity: 0.32,
    lampGlow: 1.85,
    windowGlow: 1.75,
    ambientLight: 0.16,
    exposure: 0.95,
  },
  // 24:00 Volta à meia-noite
  {
    t: 1.0,
    skyHex: 0x050915,
    fogHex: 0x070d1e,
    fogDensity: 0.0175,
    keyHex: 0x93c5fd,
    keyIntensity: 0.36,
    sunX: -14,
    sunY: 22,
    sunZ: -12,
    hemiSkyHex: 0x1e3a8a,
    hemiGroundHex: 0x090d16,
    hemiIntensity: 0.24,
    rimHex: 0x38bdf8,
    rimIntensity: 0.32,
    lampGlow: 1.85,
    windowGlow: 1.75,
    ambientLight: 0.14,
    exposure: 0.94,
  },
];

const _cA = new THREE.Color();
const _cB = new THREE.Color();

function lerpHex(hexA: number, hexB: number, t: number, out: THREE.Color): THREE.Color {
  _cA.setHex(hexA);
  _cB.setHex(hexB);
  return out.copy(_cA).lerp(_cB, t);
}

export function normalizeTimeOfDay(value: number): number {
  const m = value % 1;
  return m < 0 ? m + 1 : m;
}

export function presetToTimeOfDay(phase: PvaDayPhase): number {
  switch (phase) {
    case 'day':
      return 0.42; // ~10:05
    case 'dusk':
      return 0.78; // ~18:43
    case 'night':
      return 0.92; // ~22:05
    case 'storm':
      return 0.62; // ~14:53 com neblina fechada
  }
}

export function evaluateDayNightCycle(
  rawTimeOfDay: number,
  stormOverride = false,
): DayNightState {
  const timeOfDay = normalizeTimeOfDay(rawTimeOfDay);
  const totalMinutes = Math.floor(timeOfDay * 24 * 60) % (24 * 60);
  const hour = Math.floor(totalMinutes / 60);
  const minute = totalMinutes % 60;
  const clockText = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

  let k0 = KEYFRAMES[0];
  let k1 = KEYFRAMES[KEYFRAMES.length - 1];
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (timeOfDay >= KEYFRAMES[i].t && timeOfDay <= KEYFRAMES[i + 1].t) {
      k0 = KEYFRAMES[i];
      k1 = KEYFRAMES[i + 1];
      break;
    }
  }
  const span = Math.max(0.0001, k1.t - k0.t);
  const alpha = THREE.MathUtils.smoothstep((timeOfDay - k0.t) / span, 0, 1);

  const isNight = hour >= 20 || hour < 6;
  let phaseLabel: DayNightState['phaseLabel'];
  if (hour >= 0 && hour < 5) {
    phaseLabel = 'Madrugada';
  } else if (hour >= 5 && hour < 7) {
    phaseLabel = 'Amanhecer';
  } else if (hour >= 7 && hour < 17) {
    phaseLabel = 'Dia';
  } else if (hour >= 17 && hour < 20) {
    phaseLabel = 'Entardecer';
  } else {
    phaseLabel = 'Noite';
  }

  let pvaDayPhase: PvaDayPhase;
  if (stormOverride) {
    pvaDayPhase = 'storm';
  } else if (isNight) {
    pvaDayPhase = 'night';
  } else if (phaseLabel === 'Amanhecer' || phaseLabel === 'Entardecer') {
    pvaDayPhase = 'dusk';
  } else {
    pvaDayPhase = 'day';
  }

  const skyColor = lerpHex(k0.skyHex, k1.skyHex, alpha, new THREE.Color());
  const fogColor = lerpHex(k0.fogHex, k1.fogHex, alpha, new THREE.Color());
  const keyColor = lerpHex(k0.keyHex, k1.keyHex, alpha, new THREE.Color());
  const hemiSkyColor = lerpHex(k0.hemiSkyHex, k1.hemiSkyHex, alpha, new THREE.Color());
  const hemiGroundColor = lerpHex(
    k0.hemiGroundHex,
    k1.hemiGroundHex,
    alpha,
    new THREE.Color(),
  );
  const rimColor = lerpHex(k0.rimHex, k1.rimHex, alpha, new THREE.Color());

  let fogDensity = THREE.MathUtils.lerp(k0.fogDensity, k1.fogDensity, alpha);
  let keyIntensity = THREE.MathUtils.lerp(k0.keyIntensity, k1.keyIntensity, alpha);
  let hemiIntensity = THREE.MathUtils.lerp(k0.hemiIntensity, k1.hemiIntensity, alpha);
  let rimIntensity = THREE.MathUtils.lerp(k0.rimIntensity, k1.rimIntensity, alpha);
  let lampGlow = THREE.MathUtils.lerp(k0.lampGlow, k1.lampGlow, alpha);
  let windowGlow = THREE.MathUtils.lerp(k0.windowGlow, k1.windowGlow, alpha);
  let ambientLight = THREE.MathUtils.lerp(k0.ambientLight, k1.ambientLight, alpha);
  let exposure = THREE.MathUtils.lerp(k0.exposure, k1.exposure, alpha);
  let rainIntensity = 0;

  if (stormOverride) {
    fogDensity = Math.max(fogDensity, 0.025);
    keyIntensity *= 0.45;
    hemiIntensity *= 0.62;
    rimIntensity *= 0.72;
    lampGlow = Math.max(lampGlow, 1.45);
    windowGlow = Math.max(windowGlow, 1.4);
    ambientLight = Math.min(ambientLight, 0.44);
    exposure = 0.96;
    rainIntensity = 0.75;
    skyColor.lerp(new THREE.Color(0x162033), 0.55);
    fogColor.lerp(new THREE.Color(0x1e293b), 0.6);
  }

  return {
    timeOfDay,
    hour,
    clockText,
    phaseLabel,
    isNight,
    pvaDayPhase,
    ambientLight,
    fogDensity,
    rainIntensity,
    skyColor,
    fogColor,
    keyColor,
    keyIntensity,
    keyDirX: THREE.MathUtils.lerp(k0.sunX, k1.sunX, alpha),
    keyDirY: THREE.MathUtils.lerp(k0.sunY, k1.sunY, alpha),
    keyDirZ: THREE.MathUtils.lerp(k0.sunZ, k1.sunZ, alpha),
    hemiSkyColor,
    hemiGroundColor,
    hemiIntensity,
    rimColor,
    rimIntensity,
    lampGlow,
    windowGlow,
    exposure,
  };
}
