import type { CityBoxObstacle, CityCircleObstacle, ZoneId } from './types.ts';

export interface CityGateSpec {
  id: 'south' | 'west' | 'north' | 'east';
  targetZone: 3 | 5 | 6 | 7;
  label: string;
  /** Center of gate along wall */
  x: number;
  z: number;
  /** Walkable opening half-width along the perpendicular axis */
  halfOpening: number;
  /** Pillar positions flanking the gate */
  pillars: ReadonlyArray<readonly [number, number]>;
}

export const CITY_BOUNDS = {
  minX: -48.5,
  maxX: 48.5,
  minZ: -284.0,
  maxZ: -192.0,
  wallWestX: -50.5,
  wallEastX: 50.5,
  wallNorthZ: -285.5,
  wallSouthZ: -193.5,
} as const;

export const CITY_GATE_WEST: CityGateSpec = {
  id: 'west',
  targetZone: 5,
  label: 'Portão Oeste · Floresta Oeste',
  x: -50.5,
  z: -231.75,
  halfOpening: 2.85, // z in [-234.6, -228.9]
  pillars: [
    [-50.5, -235.6],
    [-50.5, -227.9],
  ],
};

export const CITY_GATE_NORTH: CityGateSpec = {
  id: 'north',
  targetZone: 6,
  label: 'Portão Norte · Floresta Norte',
  x: 9.3,
  z: -285.5,
  halfOpening: 2.85, // x in [6.45, 12.15]
  pillars: [
    [5.4, -285.5],
    [13.2, -285.5],
  ],
};

export const CITY_GATE_EAST: CityGateSpec = {
  id: 'east',
  targetZone: 7,
  label: 'Portão Leste · Floresta Leste',
  x: 50.5,
  z: -231.75,
  halfOpening: 2.85, // z in [-234.6, -228.9]
  pillars: [
    [50.5, -235.6],
    [50.5, -227.9],
  ],
};

export const CITY_WALL_SEGMENTS: ReadonlyArray<readonly [number, number, number, number]> = [
  // Muralha Sul (com Portão Sul central x=0)
  [-29.2, -193.5, 42.6, 1.6],
  [29.2, -193.5, 42.6, 1.6],
  // Muralha Oeste dividida pelo Portão Oeste (z = -231.75, vão [-235.25, -228.25])
  [-50.5, -210.875, 1.6, 34.75],
  [-50.5, -260.375, 1.6, 50.25],
  // Muralha Leste dividida pelo Portão Leste (z = -231.75, vão [-235.25, -228.25])
  [50.5, -210.875, 1.6, 34.75],
  [50.5, -260.375, 1.6, 50.25],
  // Muralha Norte dividida pelo Portão Norte (x = 9.3, vão [5.8, 12.8])
  [-22.75, -285.5, 57.1, 1.6],
  [32.05, -285.5, 38.5, 1.6],
];

export interface ForestZoneBounds {
  zone: 5 | 6 | 7;
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  groundCenterX: number;
  groundCenterZ: number;
  groundWidth: number;
  groundDepth: number;
  teleportX: number;
  teleportZ: number;
  teleportYaw: number;
}

export const FOREST_ZONE_BOUNDS: Record<5 | 6 | 7, ForestZoneBounds> = {
  // Parte 5 — Esquerda da cidade (-X)
  5: {
    zone: 5,
    name: 'Parte 5: Floresta Oeste',
    minX: -135.0,
    maxX: -54.0,
    minZ: -282.5,
    maxZ: -196.5,
    groundCenterX: -96.0,
    groundCenterZ: -239.5,
    groundWidth: 88.0,
    groundDepth: 96.0,
    teleportX: -62.0,
    teleportZ: -231.75,
    teleportYaw: -Math.PI / 2,
  },
  // Parte 6 — Acima / Norte da cidade (-Z)
  6: {
    zone: 6,
    name: 'Parte 6: Floresta Norte',
    minX: -48.0,
    maxX: 48.0,
    minZ: -374.5,
    maxZ: -289.5,
    groundCenterX: 0.0,
    groundCenterZ: -333.5,
    groundWidth: 104.0,
    groundDepth: 92.0,
    teleportX: 9.3,
    teleportZ: -297.5,
    teleportYaw: Math.PI,
  },
  // Parte 7 — Direita da cidade (+X)
  7: {
    zone: 7,
    name: 'Parte 7: Floresta Leste',
    minX: 54.0,
    maxX: 135.0,
    minZ: -282.5,
    maxZ: -196.5,
    groundCenterX: 96.0,
    groundCenterZ: -239.5,
    groundWidth: 88.0,
    groundDepth: 96.0,
    teleportX: 62.0,
    teleportZ: -231.75,
    teleportYaw: Math.PI / 2,
  },
};

export type ForestTreeKind = 'pine' | 'oak' | 'birch';

export interface ForestTreeSpec {
  zone: 5 | 6 | 7;
  x: number;
  z: number;
  scale: number;
  kind: ForestTreeKind;
  rot: number;
  isBorder: boolean;
}

export interface ForestRockSpec {
  zone: 5 | 6 | 7;
  x: number;
  z: number;
  radius: number;
  height: number;
  rot: number;
}

export interface ForestLogSpec {
  zone: 5 | 6 | 7;
  x: number;
  z: number;
  length: number;
  radius: number;
  yaw: number;
}

export interface ForestPropData {
  trees: ForestTreeSpec[];
  rocks: ForestRockSpec[];
  logs: ForestLogSpec[];
  ferns: Array<{ zone: 5 | 6 | 7; x: number; z: number; scale: number; rot: number }>;
  mushrooms: Array<{ zone: 5 | 6 | 7; x: number; z: number; scale: number; color: number }>;
  clearings: Array<{ zone: 5 | 6 | 7; x: number; z: number; radius: number }>;
  circleObstacles: Record<5 | 6 | 7, CityCircleObstacle[]>;
  boxObstacles: Record<5 | 6 | 7, CityBoxObstacle[]>;
}

function makeRng(seedStart: number): () => number {
  let state = seedStart >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

function distPointToSegment(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq <= 0.0001) return Math.hypot(wx, wz);
  const t = Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq));
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}

interface TrailSegment {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  halfWidth: number;
}

const ZONE_TRAILS: Record<5 | 6 | 7, TrailSegment[]> = {
  5: [
    { ax: -52.0, az: -231.75, bx: -76.0, bz: -231.75, halfWidth: 3.4 },
    { ax: -76.0, az: -231.75, bx: -96.0, bz: -239.5, halfWidth: 3.6 },
    { ax: -96.0, az: -239.5, bx: -116.0, bz: -221.0, halfWidth: 2.9 },
    { ax: -96.0, az: -239.5, bx: -114.0, bz: -260.0, halfWidth: 2.9 },
  ],
  6: [
    { ax: 9.3, az: -286.5, bx: 9.3, bz: -306.0, halfWidth: 3.4 },
    { ax: 9.3, az: -306.0, bx: 0.0, bz: -332.0, halfWidth: 3.6 },
    { ax: 0.0, az: -332.0, bx: -24.0, bz: -353.0, halfWidth: 2.9 },
    { ax: 0.0, az: -332.0, bx: 24.0, bz: -352.0, halfWidth: 2.9 },
  ],
  7: [
    { ax: 52.0, az: -231.75, bx: 76.0, bz: -231.75, halfWidth: 3.4 },
    { ax: 76.0, az: -231.75, bx: 96.0, bz: -239.5, halfWidth: 3.6 },
    { ax: 96.0, az: -239.5, bx: 115.0, bz: -220.0, halfWidth: 2.9 },
    { ax: 96.0, az: -239.5, bx: 114.0, bz: -261.0, halfWidth: 2.9 },
  ],
};

const ZONE_CLEARINGS: Array<{ zone: 5 | 6 | 7; x: number; z: number; radius: number }> = [
  { zone: 5, x: -96.0, z: -239.5, radius: 10.5 },
  { zone: 5, x: -62.0, z: -231.75, radius: 6.5 },
  { zone: 6, x: 0.0, z: -332.0, radius: 11.2 },
  { zone: 6, x: 9.3, z: -297.5, radius: 6.5 },
  { zone: 7, x: 96.0, z: -239.5, radius: 10.5 },
  { zone: 7, x: 62.0, z: -231.75, radius: 6.5 },
];

function isOnForestTrailOrClearing(zone: 5 | 6 | 7, x: number, z: number, pad = 0): boolean {
  for (const c of ZONE_CLEARINGS) {
    if (c.zone === zone && Math.hypot(x - c.x, z - c.z) < c.radius + pad) {
      return true;
    }
  }
  for (const seg of ZONE_TRAILS[zone]) {
    if (distPointToSegment(x, z, seg.ax, seg.az, seg.bx, seg.bz) < seg.halfWidth + pad) {
      return true;
    }
  }
  return false;
}

function buildForestPropData(): ForestPropData {
  const trees: ForestTreeSpec[] = [];
  const rocks: ForestRockSpec[] = [];
  const logs: ForestLogSpec[] = [];
  const ferns: ForestPropData['ferns'] = [];
  const mushrooms: ForestPropData['mushrooms'] = [];
  const circleObstacles: Record<5 | 6 | 7, CityCircleObstacle[]> = {
    5: [],
    6: [],
    7: [],
  };
  const boxObstacles: Record<5 | 6 | 7, CityBoxObstacle[]> = {
    5: [],
    6: [],
    7: [],
  };

  const rand = makeRng(0x51a7f0e5);

  const pushTree = (
    zone: 5 | 6 | 7,
    x: number,
    z: number,
    scale: number,
    kind: ForestTreeKind,
    isBorder: boolean,
  ) => {
    trees.push({
      zone,
      x,
      z,
      scale,
      kind,
      rot: rand() * Math.PI * 2,
      isBorder,
    });
    if (!isBorder) {
      circleObstacles[zone].push({
        x,
        z,
        r: 0.45 * scale + 0.32,
      });
    }
  };

  // === ÁRVORES DE BORDA EXTERNA (fechando o perímetro natural de cada floresta) ===
  // Parte 5 (Floresta Oeste): bordas oeste (-138), norte (-285.5), sul (-193.5) e leste próximo da muralha fora do portão
  for (let z = -286; z <= -193; z += 4.6) {
    pushTree(5, -138.0 + (rand() - 0.5) * 1.4, z + (rand() - 0.5) * 0.9, 1.0 + rand() * 0.45, rand() < 0.6 ? 'pine' : 'oak', true);
    if (Math.abs(z - -231.75) > 6.2) {
      pushTree(5, -53.2 + (rand() - 0.5) * 0.7, z, 0.85 + rand() * 0.25, rand() < 0.5 ? 'oak' : 'birch', true);
    }
  }
  for (let x = -135; x <= -54; x += 4.8) {
    pushTree(5, x + (rand() - 0.5) * 1.1, -285.5 + (rand() - 0.5) * 1.1, 1.0 + rand() * 0.4, rand() < 0.65 ? 'pine' : 'oak', true);
    pushTree(5, x + (rand() - 0.5) * 1.1, -193.8 + (rand() - 0.5) * 1.1, 0.95 + rand() * 0.35, rand() < 0.55 ? 'oak' : 'birch', true);
  }

  // Parte 6 (Floresta Norte): bordas norte (-377.5), oeste (-50.5), leste (+50.5) e sul próximo da muralha fora do portão Norte
  for (let x = -50; x <= 50; x += 4.6) {
    pushTree(6, x + (rand() - 0.5) * 1.2, -377.5 + (rand() - 0.5) * 1.2, 1.05 + rand() * 0.45, rand() < 0.82 ? 'pine' : 'oak', true);
    if (Math.abs(x - 9.3) > 6.2) {
      pushTree(6, x, -288.6 + (rand() - 0.5) * 0.7, 0.88 + rand() * 0.28, rand() < 0.75 ? 'pine' : 'birch', true);
    }
  }
  for (let z = -375; z <= -289; z += 4.8) {
    pushTree(6, -50.6 + (rand() - 0.5) * 1.1, z + (rand() - 0.5) * 1.0, 1.0 + rand() * 0.4, rand() < 0.8 ? 'pine' : 'oak', true);
    pushTree(6, 50.6 + (rand() - 0.5) * 1.1, z + (rand() - 0.5) * 1.0, 1.0 + rand() * 0.4, rand() < 0.8 ? 'pine' : 'oak', true);
  }

  // Parte 7 (Floresta Leste): bordas leste (+138), norte (-285.5), sul (-193.5) e oeste fora do portão Leste
  for (let z = -286; z <= -193; z += 4.6) {
    pushTree(7, 138.0 + (rand() - 0.5) * 1.4, z + (rand() - 0.5) * 0.9, 1.0 + rand() * 0.45, rand() < 0.55 ? 'oak' : 'birch', true);
    if (Math.abs(z - -231.75) > 6.2) {
      pushTree(7, 53.2 + (rand() - 0.5) * 0.7, z, 0.85 + rand() * 0.25, rand() < 0.55 ? 'birch' : 'oak', true);
    }
  }
  for (let x = 54; x <= 135; x += 4.8) {
    pushTree(7, x + (rand() - 0.5) * 1.1, -285.5 + (rand() - 0.5) * 1.1, 1.0 + rand() * 0.4, rand() < 0.6 ? 'oak' : 'birch', true);
    pushTree(7, x + (rand() - 0.5) * 1.1, -193.8 + (rand() - 0.5) * 1.1, 0.95 + rand() * 0.35, rand() < 0.5 ? 'birch' : 'pine', true);
  }

  // === INTERIOR DAS FLORESTAS (árvores, rochas musgosas, troncos caídos, samambaias e cogumelos) ===
  const zoneSpecs: Array<{
    zone: 5 | 6 | 7;
    treeAttempts: number;
    rockAttempts: number;
    logAttempts: number;
    kindWeights: [number, number]; // [pineCutoff, oakCutoff], remainder birch
    mushroomColors: [number, number];
  }> = [
    {
      zone: 5,
      treeAttempts: 95,
      rockAttempts: 18,
      logAttempts: 9,
      kindWeights: [0.45, 0.82], // bosque esmeralda (pinheiros + carvalhos + bétulas)
      mushroomColors: [0x34d399, 0x38bdf8],
    },
    {
      zone: 6,
      treeAttempts: 110,
      rockAttempts: 22,
      logAttempts: 10,
      kindWeights: [0.74, 0.90], // pinheiral boreal denso
      mushroomColors: [0x2dd4bf, 0xa78bfa],
    },
    {
      zone: 7,
      treeAttempts: 95,
      rockAttempts: 18,
      logAttempts: 9,
      kindWeights: [0.28, 0.68], // mata luminosa com muitos carvalhos e bétulas
      mushroomColors: [0xfbbf24, 0xf472b6],
    },
  ];

  const isOccupied = (zone: 5 | 6 | 7, x: number, z: number, minGap: number): boolean => {
    for (const c of circleObstacles[zone]) {
      if (Math.hypot(x - c.x, z - c.z) < c.r + minGap) return true;
    }
    for (const b of boxObstacles[zone]) {
      if (Math.abs(x - b.x) < b.hx + minGap && Math.abs(z - b.z) < b.hz + minGap) {
        return true;
      }
    }
    return false;
  };

  for (const cfg of zoneSpecs) {
    const b = FOREST_ZONE_BOUNDS[cfg.zone];
    const padMinX = b.minX + 3.2;
    const padMaxX = b.maxX - 3.2;
    const padMinZ = b.minZ + 3.2;
    const padMaxZ = b.maxZ - 3.2;

    // Árvores caminháveis no interior
    for (let i = 0; i < cfg.treeAttempts; i++) {
      const tx = padMinX + rand() * (padMaxX - padMinX);
      const tz = padMinZ + rand() * (padMaxZ - padMinZ);
      if (isOnForestTrailOrClearing(cfg.zone, tx, tz, 1.3)) continue;
      if (isOccupied(cfg.zone, tx, tz, 4.1)) continue;
      const rKind = rand();
      const kind: ForestTreeKind =
        rKind < cfg.kindWeights[0]
          ? 'pine'
          : rKind < cfg.kindWeights[1]
            ? 'oak'
            : 'birch';
      const scale = 0.88 + rand() * 0.56;
      pushTree(cfg.zone, tx, tz, scale, kind, false);
    }

    // Rochas musgosas
    for (let i = 0; i < cfg.rockAttempts; i++) {
      const rx = padMinX + rand() * (padMaxX - padMinX);
      const rz = padMinZ + rand() * (padMaxZ - padMinZ);
      if (isOnForestTrailOrClearing(cfg.zone, rx, rz, 0.9)) continue;
      if (isOccupied(cfg.zone, rx, rz, 2.8)) continue;
      const radius = 0.72 + rand() * 0.65;
      rocks.push({
        zone: cfg.zone,
        x: rx,
        z: rz,
        radius,
        height: 0.75 + rand() * 0.75,
        rot: rand() * Math.PI * 2,
      });
      circleObstacles[cfg.zone].push({
        x: rx,
        z: rz,
        r: radius + 0.35,
      });
    }

    // Troncos caídos
    for (let i = 0; i < cfg.logAttempts; i++) {
      const lx = padMinX + 4 + rand() * (padMaxX - padMinX - 8);
      const lz = padMinZ + 4 + rand() * (padMaxZ - padMinZ - 8);
      if (isOnForestTrailOrClearing(cfg.zone, lx, lz, 2.2)) continue;
      if (isOccupied(cfg.zone, lx, lz, 3.2)) continue;
      const length = 2.6 + rand() * 1.4;
      const radius = 0.28 + rand() * 0.1;
      const alignX = rand() > 0.5;
      const yaw = alignX ? (rand() - 0.5) * 0.25 : Math.PI / 2 + (rand() - 0.5) * 0.25;
      logs.push({ zone: cfg.zone, x: lx, z: lz, length, radius, yaw });
      boxObstacles[cfg.zone].push({
        x: lx,
        z: lz,
        hx: alignX ? length * 0.5 + 0.2 : radius + 0.35,
        hz: alignX ? radius + 0.35 : length * 0.5 + 0.2,
      });
    }

    // Samambaias e cogumelos decorativos (caminháveis)
    for (let i = 0; i < 65; i++) {
      const fx = b.minX + 1.5 + rand() * (b.maxX - b.minX - 3);
      const fz = b.minZ + 1.5 + rand() * (b.maxZ - b.minZ - 3);
      if (isOnForestTrailOrClearing(cfg.zone, fx, fz, -0.4)) continue;
      ferns.push({
        zone: cfg.zone,
        x: fx,
        z: fz,
        scale: 0.75 + rand() * 0.7,
        rot: rand() * Math.PI * 2,
      });
    }

    for (let i = 0; i < 24; i++) {
      const mx = b.minX + 3 + rand() * (b.maxX - b.minX - 6);
      const mz = b.minZ + 3 + rand() * (b.maxZ - b.minZ - 6);
      if (isOnForestTrailOrClearing(cfg.zone, mx, mz, -0.2)) continue;
      mushrooms.push({
        zone: cfg.zone,
        x: mx,
        z: mz,
        scale: 0.7 + rand() * 0.55,
        color: rand() > 0.5 ? cfg.mushroomColors[0] : cfg.mushroomColors[1],
      });
    }
  }

  return {
    trees,
    rocks,
    logs,
    ferns,
    mushrooms,
    clearings: ZONE_CLEARINGS,
    circleObstacles,
    boxObstacles,
  };
}

export const FOREST_PROP_DATA: ForestPropData = buildForestPropData();

export function getZoneFromCoords(x: number, z: number): ZoneId {
  if (z < -286.5) return 6;
  if (z < -187.5) {
    if (x < -50.5) return 5;
    if (x > 50.5) return 7;
    return 4;
  }
  if (z < -91.5) return 3;
  if (z < -24.5) return 2;
  return 1;
}

export function getZoneLabel(zone: ZoneId): string {
  switch (zone) {
    case 1:
      return 'Parte 1: Clareira';
    case 2:
      return 'Parte 2: Ruínas';
    case 3:
      return 'Parte 3: Cidadela Abissal';
    case 4:
      return 'Parte 4: Cidade Humana';
    case 5:
      return 'Parte 5: Floresta Oeste';
    case 6:
      return 'Parte 6: Floresta Norte';
    case 7:
      return 'Parte 7: Floresta Leste';
  }
}

export function sanitizeZoneId(raw: unknown): ZoneId {
  const n = Math.round(Number(raw));
  if (n >= 1 && n <= 7) return n as ZoneId;
  return 1;
}

export function resolveSingleForestCollisions(
  zone: 5 | 6 | 7,
  x: number,
  z: number,
): [number, number] {
  const bounds = FOREST_ZONE_BOUNDS[zone];
  let px = Math.max(bounds.minX, Math.min(bounds.maxX, x));
  let pz = Math.max(bounds.minZ, Math.min(bounds.maxZ, z));

  for (const b of FOREST_PROP_DATA.boxObstacles[zone]) {
    const dx = px - b.x;
    const dz = pz - b.z;
    const ox = b.hx - Math.abs(dx);
    const oz = b.hz - Math.abs(dz);
    if (ox > 0 && oz > 0) {
      if (ox < oz) px += dx >= 0 ? ox : -ox;
      else pz += dz >= 0 ? oz : -oz;
    }
  }

  for (const c of FOREST_PROP_DATA.circleObstacles[zone]) {
    const dx = px - c.x;
    const dz = pz - c.z;
    const dist = Math.hypot(dx, dz);
    if (dist < c.r) {
      if (dist > 0.001) {
        px = c.x + (dx / dist) * c.r;
        pz = c.z + (dz / dist) * c.r;
      } else {
        pz = c.z + c.r;
      }
    }
  }

  return [
    Math.max(bounds.minX, Math.min(bounds.maxX, px)),
    Math.max(bounds.minZ, Math.min(bounds.maxZ, pz)),
  ];
}

export function inWestGateOpening(z: number): boolean {
  return Math.abs(z - CITY_GATE_WEST.z) <= CITY_GATE_WEST.halfOpening;
}

export function inEastGateOpening(z: number): boolean {
  return Math.abs(z - CITY_GATE_EAST.z) <= CITY_GATE_EAST.halfOpening;
}

export function inNorthGateOpening(x: number): boolean {
  return Math.abs(x - CITY_GATE_NORTH.x) <= CITY_GATE_NORTH.halfOpening;
}

/**
 * Resolve movimento no conjunto Cidade Humana (Parte 4) <-> Floresta Oeste (5),
 * Floresta Norte (6) e Floresta Leste (7), preservando passagem pelos 3 portões.
 */
export function resolveCityAndForestMovement(
  prevX: number,
  prevZ: number,
  nextX: number,
  nextZ: number,
  resolveCityInner: (x: number, z: number) => [number, number],
  zone4Unlocked: boolean,
): [number, number] {
  const b5 = FOREST_ZONE_BOUNDS[5];
  const b6 = FOREST_ZONE_BOUNDS[6];
  const b7 = FOREST_ZONE_BOUNDS[7];

  // 1. Vindo de dentro ou próximo da Parte 5 (Floresta Oeste)
  if (prevX <= b5.maxX) {
    if (nextX > b5.maxX) {
      if (inWestGateOpening(nextZ)) {
        return [nextX, Math.max(CITY_GATE_WEST.z - CITY_GATE_WEST.halfOpening, Math.min(CITY_GATE_WEST.z + CITY_GATE_WEST.halfOpening, nextZ))];
      }
      return resolveSingleForestCollisions(5, b5.maxX, nextZ);
    }
    return resolveSingleForestCollisions(5, nextX, nextZ);
  }

  // Corredor do Portão Oeste (entre x = -54 e x = -48.5)
  if (prevX < CITY_BOUNDS.minX) {
    if (nextX <= b5.maxX) return resolveSingleForestCollisions(5, nextX, nextZ);
    if (nextX >= CITY_BOUNDS.minX) return resolveCityInner(nextX, nextZ);
    return [
      nextX,
      Math.max(
        CITY_GATE_WEST.z - CITY_GATE_WEST.halfOpening,
        Math.min(CITY_GATE_WEST.z + CITY_GATE_WEST.halfOpening, nextZ),
      ),
    ];
  }

  // 2. Vindo de dentro da Parte 7 (Floresta Leste)
  if (prevX >= b7.minX) {
    if (nextX < b7.minX) {
      if (inEastGateOpening(nextZ)) {
        return [nextX, Math.max(CITY_GATE_EAST.z - CITY_GATE_EAST.halfOpening, Math.min(CITY_GATE_EAST.z + CITY_GATE_EAST.halfOpening, nextZ))];
      }
      return resolveSingleForestCollisions(7, b7.minX, nextZ);
    }
    return resolveSingleForestCollisions(7, nextX, nextZ);
  }

  // Corredor do Portão Leste (entre x = 48.5 e x = 54.0)
  if (prevX > CITY_BOUNDS.maxX) {
    if (nextX >= b7.minX) return resolveSingleForestCollisions(7, nextX, nextZ);
    if (nextX <= CITY_BOUNDS.maxX) return resolveCityInner(nextX, nextZ);
    return [
      nextX,
      Math.max(
        CITY_GATE_EAST.z - CITY_GATE_EAST.halfOpening,
        Math.min(CITY_GATE_EAST.z + CITY_GATE_EAST.halfOpening, nextZ),
      ),
    ];
  }

  // 3. Vindo de dentro da Parte 6 (Floresta Norte)
  if (prevZ <= b6.maxZ) {
    if (nextZ > b6.maxZ) {
      if (inNorthGateOpening(nextX)) {
        return [Math.max(CITY_GATE_NORTH.x - CITY_GATE_NORTH.halfOpening, Math.min(CITY_GATE_NORTH.x + CITY_GATE_NORTH.halfOpening, nextX)), nextZ];
      }
      return resolveSingleForestCollisions(6, nextX, b6.maxZ);
    }
    return resolveSingleForestCollisions(6, nextX, nextZ);
  }

  // Corredor do Portão Norte (entre z = -289.5 e z = -284.0)
  if (prevZ < CITY_BOUNDS.minZ) {
    if (nextZ <= b6.maxZ) return resolveSingleForestCollisions(6, nextX, nextZ);
    if (nextZ >= CITY_BOUNDS.minZ) return resolveCityInner(nextX, nextZ);
    return [
      Math.max(
        CITY_GATE_NORTH.x - CITY_GATE_NORTH.halfOpening,
        Math.min(CITY_GATE_NORTH.x + CITY_GATE_NORTH.halfOpening, nextX),
      ),
      nextZ,
    ];
  }

  // 4. Dentro da Cidade Humana (Parte 4)
  if (nextZ > CITY_BOUNDS.maxZ) {
    if (zone4Unlocked && Math.abs(nextX) <= 4.1) {
      return [nextX, nextZ];
    }
    return [Math.max(CITY_BOUNDS.minX, Math.min(CITY_BOUNDS.maxX, nextX)), CITY_BOUNDS.maxZ];
  }
  if (nextX < CITY_BOUNDS.minX && inWestGateOpening(nextZ)) {
    return [nextX, nextZ];
  }
  if (nextX > CITY_BOUNDS.maxX && inEastGateOpening(nextZ)) {
    return [nextX, nextZ];
  }
  if (nextZ < CITY_BOUNDS.minZ && inNorthGateOpening(nextX)) {
    return [nextX, nextZ];
  }

  return resolveCityInner(nextX, nextZ);
}
