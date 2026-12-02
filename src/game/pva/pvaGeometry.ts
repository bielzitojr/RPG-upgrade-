import {
  PvaAgentSpec,
  PvaConcealmentZone,
  PvaFieldZone,
  PvaObstacle,
  PvaRangeTier,
  PvaSamplePointResult,
  PvaVec3,
  PvaWorldObject,
  VisionConfig,
} from './pvaTypes';

const RAD_TO_DEG = 180 / Math.PI;
const EPS = 1e-6;

export interface RayHitResult {
  hit: boolean;
  t: number;
  obstacleId: string | null;
}

export function wrapAngleRad(a: number): number {
  let r = (a + Math.PI) % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r - Math.PI;
}

export function computeEyeTransform(
  agent: PvaAgentSpec,
  outOrigin: PvaVec3,
  outForward: PvaVec3,
): { gazeYaw: number; gazePitch: number } {
  const gazeYaw = wrapAngleRad(
    agent.bodyYaw + (agent.headYaw ?? 0) + (agent.eyeYaw ?? 0),
  );
  const gazePitch = Math.max(
    -1.35,
    Math.min(1.35, (agent.headPitch ?? 0) + (agent.eyePitch ?? 0)),
  );
  const cosP = Math.cos(gazePitch);
  outForward.x = Math.sin(gazeYaw) * cosP;
  outForward.y = Math.sin(gazePitch);
  outForward.z = Math.cos(gazeYaw) * cosP;

  const eyeHeight = agent.eyeHeight ?? 1.52;
  const eyeForwardOffset = agent.eyeForwardOffset ?? 0.21;
  outOrigin.x = agent.x + Math.sin(gazeYaw) * eyeForwardOffset;
  outOrigin.y = agent.y + eyeHeight + Math.sin(gazePitch) * 0.08;
  outOrigin.z = agent.z + Math.cos(gazeYaw) * eyeForwardOffset;

  return { gazeYaw, gazePitch };
}

export function classifyRangeTier(
  distance: number,
  config: VisionConfig,
): PvaRangeTier {
  if (distance <= config.shortRange) return 'short';
  if (distance <= config.mediumRange) return 'medium';
  if (distance <= config.longRange) return 'long';
  return 'beyond';
}

export function evaluateFieldOfView(
  eyeOrigin: PvaVec3,
  gazeYaw: number,
  gazePitch: number,
  targetCenter: PvaVec3,
  config: VisionConfig,
  targetRadiusBiasDeg = 0,
): {
  zone: PvaFieldZone;
  horizAngleDeg: number;
  vertAngleDeg: number;
  distance: number;
} {
  const dx = targetCenter.x - eyeOrigin.x;
  const dy = targetCenter.y - eyeOrigin.y;
  const dz = targetCenter.z - eyeOrigin.z;
  const horizDist = Math.hypot(dx, dz);
  const distance = Math.hypot(horizDist, dy);

  if (distance < 0.001) {
    return { zone: 'central', horizAngleDeg: 0, vertAngleDeg: 0, distance: 0 };
  }

  const targetYaw = Math.atan2(dx, dz);
  const signedHorizRad = wrapAngleRad(targetYaw - gazeYaw);
  const horizAngleDeg = signedHorizRad * RAD_TO_DEG;

  const targetPitch = Math.atan2(dy, Math.max(0.001, horizDist));
  const vertAngleDeg = (targetPitch - gazePitch) * RAD_TO_DEG;

  const absH = Math.max(0, Math.abs(horizAngleDeg) - targetRadiusBiasDeg);
  const absV = Math.max(0, Math.abs(vertAngleDeg) - targetRadiusBiasDeg * 0.65);

  const halfCentralH = config.centralVisionAngle * 0.5;
  const halfPeriphH = config.peripheralVisionAngle * 0.5;
  const halfVert = config.verticalVisionAngle * 0.5;

  if (absV > halfVert) {
    return { zone: 'blind', horizAngleDeg, vertAngleDeg, distance };
  }
  if (absH <= halfCentralH) {
    return { zone: 'central', horizAngleDeg, vertAngleDeg, distance };
  }
  if (absH <= halfPeriphH) {
    return { zone: 'peripheral', horizAngleDeg, vertAngleDeg, distance };
  }
  return { zone: 'blind', horizAngleDeg, vertAngleDeg, distance };
}

export function segmentIntersectsAabb(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number,
  obs: Extract<PvaObstacle, { kind: 'aabb' }>,
): number | null {
  const minX = obs.x - obs.hx;
  const maxX = obs.x + obs.hx;
  const minZ = obs.z - obs.hz;
  const maxZ = obs.z + obs.hz;
  const minY = obs.minY;
  const maxY = obs.maxY;

  let tMin = 0;
  let tMax = maxDist;

  if (Math.abs(dx) < EPS) {
    if (ox < minX || ox > maxX) return null;
  } else {
    const inv = 1 / dx;
    let t1 = (minX - ox) * inv;
    let t2 = (maxX - ox) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (Math.abs(dy) < EPS) {
    if (oy < minY || oy > maxY) return null;
  } else {
    const inv = 1 / dy;
    let t1 = (minY - oy) * inv;
    let t2 = (maxY - oy) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (Math.abs(dz) < EPS) {
    if (oz < minZ || oz > maxZ) return null;
  } else {
    const inv = 1 / dz;
    let t1 = (minZ - oz) * inv;
    let t2 = (maxZ - oz) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (tMin >= 0.05 && tMin <= maxDist) return tMin;
  if (tMax >= 0.05 && tMin < 0.05 && tMax <= maxDist) return tMax;
  return null;
}

export function segmentIntersectsCylinder(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number,
  obs: Extract<PvaObstacle, { kind: 'cylinder' }>,
): number | null {
  const rx = ox - obs.x;
  const rz = oz - obs.z;
  const a = dx * dx + dz * dz;
  const rSq = obs.r * obs.r;

  if (a < EPS) {
    // Raio quase vertical
    if (rx * rx + rz * rz > rSq) return null;
    if (Math.abs(dy) < EPS) return null;
    const t1 = (obs.minY - oy) / dy;
    const t2 = (obs.maxY - oy) / dy;
    const tEnter = Math.max(0.05, Math.min(t1, t2));
    if (tEnter <= maxDist) return tEnter;
    return null;
  }

  const b = 2 * (rx * dx + rz * dz);
  const c = rx * rx + rz * rz - rSq;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;

  const sqrtDisc = Math.sqrt(disc);
  const inv2a = 0.5 / a;
  const t1 = (-b - sqrtDisc) * inv2a;
  const t2 = (-b + sqrtDisc) * inv2a;

  const checkT = (t: number): boolean => {
    if (t < 0.05 || t > maxDist) return false;
    const hy = oy + dy * t;
    return hy >= obs.minY && hy <= obs.maxY;
  };

  if (checkT(t1)) return t1;
  if (checkT(t2)) return t2;

  // Verifica intersecção nas tampas caso o segmento entre por cima ou baixo
  if (Math.abs(dy) > EPS) {
    const tTop = (obs.maxY - oy) / dy;
    if (tTop >= 0.05 && tTop <= maxDist) {
      const tx = ox + dx * tTop - obs.x;
      const tz = oz + dz * tTop - obs.z;
      if (tx * tx + tz * tz <= rSq) return tTop;
    }
    const tBot = (obs.minY - oy) / dy;
    if (tBot >= 0.05 && tBot <= maxDist) {
      const tx = ox + dx * tBot - obs.x;
      const tz = oz + dz * tBot - obs.z;
      if (tx * tx + tz * tz <= rSq) return tBot;
    }
  }
  return null;
}

export function traceSegmentTransmission(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  obstacles: readonly PvaObstacle[],
): { transmission: number; occludedById: string | null } {
  const vx = bx - ax;
  const vy = by - ay;
  const vz = bz - az;
  const dist = Math.hypot(vx, vy, vz);
  if (dist < 0.05) {
    return { transmission: 1, occludedById: null };
  }
  const invDist = 1 / dist;
  const dx = vx * invDist;
  const dy = vy * invDist;
  const dz = vz * invDist;
  const maxDist = Math.max(0.05, dist - 0.12);

  let transmission = 1.0;
  let primaryBlocker: string | null = null;
  let closestT = Infinity;

  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    if (!obs.opaque && obs.transmission >= 0.99) continue;

    // Rejeição rápida por bounding vertical
    if (ay < obs.minY && by < obs.minY) continue;
    if (ay > obs.maxY && by > obs.maxY) continue;

    let hitT: number | null = null;
    if (obs.kind === 'aabb') {
      hitT = segmentIntersectsAabb(ax, ay, az, dx, dy, dz, maxDist, obs);
    } else {
      hitT = segmentIntersectsCylinder(ax, ay, az, dx, dy, dz, maxDist, obs);
    }

    if (hitT !== null) {
      if (obs.opaque && obs.transmission <= 0.01) {
        return { transmission: 0, occludedById: obs.id };
      }
      transmission *= Math.max(0.05, Math.min(1, obs.transmission));
      if (hitT < closestT) {
        closestT = hitT;
        primaryBlocker = obs.id;
      }
      if (transmission <= 0.03) {
        return { transmission: 0, occludedById: primaryBlocker };
      }
    }
  }

  return { transmission, occludedById: primaryBlocker };
}

const SAMPLE_WEIGHTS = [0.28, 0.34, 0.14, 0.14, 0.1] as const;
const SAMPLE_LABELS = [
  'head',
  'torso',
  'left_flank',
  'right_flank',
  'lower',
] as const;

export function sampleTargetVisibility(
  eyeOrigin: PvaVec3,
  target: PvaWorldObject,
  obstacles: readonly PvaObstacle[],
  concealmentZones: readonly PvaConcealmentZone[],
  outPoints?: PvaSamplePointResult[],
): {
  exposure: number;
  visibleCount: number;
  samplePoints: PvaSamplePointResult[];
  concealmentPenalty: number;
} {
  const results: PvaSamplePointResult[] = outPoints ?? [];
  results.length = 0;

  const toEyeX = eyeOrigin.x - target.x;
  const toEyeZ = eyeOrigin.z - target.z;
  const horizLen = Math.hypot(toEyeX, toEyeZ) || 1;
  // Vetor lateral perpendicular à linha de visão para amostragem dos flancos
  const perpX = -toEyeZ / horizLen;
  const perpZ = toEyeX / horizLen;
  const halfSpan = Math.max(target.width, target.depth) * 0.38;

  const coords: ReadonlyArray<readonly [number, number, number]> = [
    [target.x, target.y + target.height * 0.88, target.z],
    [target.x, target.y + target.height * 0.54, target.z],
    [
      target.x - perpX * halfSpan,
      target.y + target.height * 0.56,
      target.z - perpZ * halfSpan,
    ],
    [
      target.x + perpX * halfSpan,
      target.y + target.height * 0.56,
      target.z + perpZ * halfSpan,
    ],
    [target.x, target.y + target.height * 0.22, target.z],
  ];

  let exposure = 0;
  let visibleCount = 0;

  for (let i = 0; i < 5; i++) {
    const [px, py, pz] = coords[i];
    const hit = traceSegmentTransmission(
      eyeOrigin.x,
      eyeOrigin.y,
      eyeOrigin.z,
      px,
      py,
      pz,
      obstacles,
    );
    const isVis = hit.transmission > 0.04;
    if (isVis) {
      visibleCount++;
      exposure += SAMPLE_WEIGHTS[i] * hit.transmission;
    }
    results.push({
      label: SAMPLE_LABELS[i],
      x: px,
      y: py,
      z: pz,
      visible: isVis,
      occludedById: hit.occludedById,
      transmission: hit.transmission,
    });
  }

  // Verifica se o alvo está parcialmente oculto por vegetação/fumaça local
  let concealmentPenalty = 0;
  for (let i = 0; i < concealmentZones.length; i++) {
    const cz = concealmentZones[i];
    const dx = target.x - cz.x;
    const dz = target.z - cz.z;
    if (dx * dx + dz * dz <= cz.radius * cz.radius && target.y <= cz.y + cz.height) {
      const heightRatio = Math.min(1, cz.height / Math.max(0.4, target.height));
      const zonePenalty = cz.concealmentFactor * (0.45 + 0.55 * heightRatio);
      concealmentPenalty = Math.max(concealmentPenalty, zonePenalty);
    }
  }

  return {
    exposure: Math.max(0, Math.min(1, exposure * (1 - concealmentPenalty * 0.65))),
    visibleCount,
    samplePoints: results,
    concealmentPenalty,
  };
}
