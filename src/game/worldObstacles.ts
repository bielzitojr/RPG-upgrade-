import {
  CITY_BOUNDS,
  CITY_WALL_SEGMENTS,
  FOREST_PROP_DATA,
  FOREST_ZONE_BOUNDS,
  getZoneFromCoords,
  inEastGateOpening,
  inNorthGateOpening,
  inWestGateOpening,
} from './forestZones.ts';
import type { CityBoxObstacle, CityCircleObstacle, ZoneId } from './types.ts';

export const ALTAR_POS = { x: -13.0, z: 10.0 } as const;
export const ALTAR_RADIUS = 3.6;
export const CITY_ALTAR_POS = { x: 0.0, z: -256.0 } as const;
export const CITY_ALTAR_RADIUS = 3.8;
export const BARRIER_POS = { x: 0, z: -21.8 } as const;
export const BARRIER2_POS = { x: 0, z: -87.2 } as const;
export const BARRIER3_POS = { x: 0, z: -182.6 } as const;

export type CityBuildingKind =
  | 'ferreiro'
  | 'alquimista'
  | 'torre_mago'
  | 'biblioteca'
  | 'mercado'
  | 'taverna'
  | 'padaria'
  | 'guilda'
  | 'templo'
  | 'oficina'
  | 'herbalista'
  | 'observatorio'
  | 'casa_nobre'
  | 'casa';

export type CityStallTheme =
  | 'frutas'
  | 'pocoes'
  | 'tecidos'
  | 'paes'
  | 'armas'
  | 'pergaminhos';

export const CITY_HOUSE_SPECS: Array<{
  x: number;
  z: number;
  w: number;
  d: number;
  floors: 1 | 2;
  roofColor: number;
  wallColor: number;
  yaw: number;
  kind: CityBuildingKind;
}> = [
  // === ÁREA COMERCIAL · RUA DO COMÉRCIO & PRAÇA DO MERCADO ===
  { x: -28.0, z: -202.5, w: 9.0, d: 7.2, floors: 1, roofColor: 0xb45309, wallColor: 0xfde68a, yaw: Math.PI, kind: 'padaria' },
  { x: -15.5, z: -202.5, w: 9.0, d: 7.2, floors: 1, roofColor: 0x334155, wallColor: 0xd6d3d1, yaw: Math.PI, kind: 'ferreiro' },
  { x: 15.5, z: -202.5, w: 9.0, d: 7.2, floors: 2, roofColor: 0x7c2d12, wallColor: 0xfef3c7, yaw: Math.PI, kind: 'taverna' },
  { x: 28.0, z: -202.5, w: 9.0, d: 7.2, floors: 1, roofColor: 0x78350f, wallColor: 0xf5ebd6, yaw: Math.PI, kind: 'oficina' },
  { x: -24.5, z: -224.5, w: 10.2, d: 8.6, floors: 2, roofColor: 0x9a3412, wallColor: 0xf5ebd6, yaw: Math.PI / 2, kind: 'mercado' },
  { x: 24.5, z: -220.0, w: 9.8, d: 8.0, floors: 2, roofColor: 0x115e59, wallColor: 0xe2e8f0, yaw: -Math.PI / 2, kind: 'alquimista' },
  { x: 24.5, z: -230.5, w: 9.2, d: 7.6, floors: 1, roofColor: 0x0f766e, wallColor: 0xecfdf5, yaw: -Math.PI / 2, kind: 'herbalista' },

  // === PRAÇA REAL & DISTRITO CÍVICO-ARCANO ===
  { x: -22.5, z: -253.5, w: 10.0, d: 8.2, floors: 2, roofColor: 0x1e3a8a, wallColor: 0xf1f5f9, yaw: Math.PI / 2, kind: 'biblioteca' },
  { x: 22.5, z: -253.5, w: 9.4, d: 8.2, floors: 2, roofColor: 0x312e81, wallColor: 0xcbd5e1, yaw: -Math.PI / 2, kind: 'torre_mago' },
  { x: -18.5, z: -274.0, w: 9.2, d: 7.6, floors: 2, roofColor: 0x1e3a8a, wallColor: 0xf8fafc, yaw: 0, kind: 'templo' },
  { x: 0.0, z: -275.5, w: 9.4, d: 7.8, floors: 2, roofColor: 0x1e40af, wallColor: 0xe2e8f0, yaw: 0, kind: 'observatorio' },
  { x: 18.5, z: -274.0, w: 9.2, d: 7.6, floors: 2, roofColor: 0x7c2d12, wallColor: 0xe7e5e4, yaw: 0, kind: 'guilda' },

  // === BAIRRO RESIDENCIAL OESTE ===
  { x: -42.5, z: -208.0, w: 8.8, d: 7.4, floors: 2, roofColor: 0x9a3412, wallColor: 0xfef3c7, yaw: Math.PI / 2, kind: 'casa' },
  { x: -42.5, z: -223.5, w: 9.2, d: 7.8, floors: 2, roofColor: 0x334155, wallColor: 0xfde68a, yaw: Math.PI / 2, kind: 'casa_nobre' },
  { x: -42.5, z: -240.0, w: 8.8, d: 7.4, floors: 2, roofColor: 0x78350f, wallColor: 0xf5ebd6, yaw: Math.PI / 2, kind: 'casa' },
  { x: -42.5, z: -256.0, w: 9.2, d: 7.8, floors: 2, roofColor: 0x475569, wallColor: 0xfef3c7, yaw: Math.PI / 2, kind: 'casa_nobre' },
  { x: -42.5, z: -271.5, w: 8.8, d: 7.4, floors: 2, roofColor: 0xb45309, wallColor: 0xfef9c3, yaw: Math.PI / 2, kind: 'casa' },

  // === BAIRRO RESIDENCIAL LESTE ===
  { x: 42.5, z: -208.0, w: 8.8, d: 7.4, floors: 2, roofColor: 0x9a3412, wallColor: 0xfef3c7, yaw: -Math.PI / 2, kind: 'casa' },
  { x: 42.5, z: -223.5, w: 9.2, d: 7.8, floors: 2, roofColor: 0x334155, wallColor: 0xfde68a, yaw: -Math.PI / 2, kind: 'casa_nobre' },
  { x: 42.5, z: -240.0, w: 8.8, d: 7.4, floors: 2, roofColor: 0x115e59, wallColor: 0xf1f5f9, yaw: -Math.PI / 2, kind: 'casa' },
  { x: 42.5, z: -256.0, w: 9.2, d: 7.8, floors: 2, roofColor: 0x1e3a5f, wallColor: 0xfef3c7, yaw: -Math.PI / 2, kind: 'casa_nobre' },
  { x: 42.5, z: -271.5, w: 8.8, d: 7.4, floors: 2, roofColor: 0xb45309, wallColor: 0xf5ebd6, yaw: -Math.PI / 2, kind: 'casa' },
];

export const CITY_GARDEN_TREES: ReadonlyArray<readonly [number, number]> = [
  [-42.5, -215.75],
  [-42.5, -248.0],
  [-42.5, -263.75],
  [42.5, -215.75],
  [42.5, -248.0],
  [42.5, -263.75],
];

export const CITY_STALL_SPECS: Array<{
  x: number;
  z: number;
  yaw: number;
  stripeColor: number;
  theme: CityStallTheme;
}> = [
  { x: -11.5, z: -214.0, yaw: Math.PI / 4, stripeColor: 0xdc2626, theme: 'frutas' },
  { x: 11.5, z: -214.0, yaw: -Math.PI / 4, stripeColor: 0x2563eb, theme: 'pocoes' },
  { x: -12.2, z: -225.0, yaw: Math.PI / 2, stripeColor: 0x7c3aed, theme: 'tecidos' },
  { x: 12.2, z: -225.0, yaw: -Math.PI / 2, stripeColor: 0x991b1b, theme: 'armas' },
  { x: -11.5, z: -236.0, yaw: (Math.PI * 3) / 4, stripeColor: 0xd97706, theme: 'paes' },
  { x: 11.5, z: -236.0, yaw: (-Math.PI * 3) / 4, stripeColor: 0x059669, theme: 'pergaminhos' },
];

export const CITY_LAMP_COORDS: ReadonlyArray<readonly [number, number]> = [
  [-6.4, -202],
  [6.4, -202],
  [-6.4, -214],
  [6.4, -214],
  [-6.4, -236],
  [6.4, -236],
  [-6.4, -245],
  [6.4, -245],
  [-9.8, -256],
  [9.8, -256],
  [-6.4, -266],
  [6.4, -266],
  [-21.8, -206.8],
  [21.8, -206.8],
  [-33.0, -215.75],
  [-33.0, -227.2],
  [-33.0, -248.0],
  [-33.0, -263.75],
  [33.0, -215.75],
  [33.0, -227.2],
  [33.0, -248.0],
  [33.0, -263.75],
];

export const CITY_COLLISION_BOXES: CityBoxObstacle[] = [
  { x: -6.2, z: -194.2, hx: 1.9, hz: 1.9 },
  { x: 6.2, z: -194.2, hx: 1.9, hz: 1.9 },
  { x: -50.5, z: -235.6, hx: 1.4, hz: 1.1 },
  { x: -50.5, z: -227.9, hx: 1.4, hz: 1.1 },
  { x: 50.5, z: -235.6, hx: 1.4, hz: 1.1 },
  { x: 50.5, z: -227.9, hx: 1.4, hz: 1.1 },
  { x: 5.4, z: -285.5, hx: 1.1, hz: 1.4 },
  { x: 13.2, z: -285.5, hx: 1.1, hz: 1.4 },
  ...CITY_HOUSE_SPECS.map((h) => ({
    x: h.x,
    z: h.z,
    hx: h.w * 0.5 + 0.35,
    hz: h.d * 0.5 + 0.35,
  })),
  ...CITY_STALL_SPECS.map((s) => {
    const rotated90 = Math.abs(Math.sin(s.yaw)) > 0.85;
    return {
      x: s.x,
      z: s.z,
      hx: rotated90 ? 1.35 : 1.75,
      hz: rotated90 ? 1.75 : 1.65,
    };
  }),
  { x: -31.2, z: -219.5, hx: 0.72, hz: 1.75 },
  { x: -31.2, z: -230.5, hx: 0.72, hz: 1.75 },
  { x: 31.2, z: -215.8, hx: 0.72, hz: 1.75 },
  { x: 31.2, z: -235.2, hx: 0.72, hz: 1.75 },
  ...CITY_GARDEN_TREES.map(([gx, gz]) => ({
    x: gx + (gx < 0 ? 2.25 : -2.25),
    z: gz,
    hx: 0.65,
    hz: 1.2,
  })),
];

export const ALTAR_COLLISION_CIRCLES: CityCircleObstacle[] = [
  { x: ALTAR_POS.x, z: ALTAR_POS.z, r: 1.05 },
  ...Array.from({ length: 4 }, (_, i) => {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    return {
      x: ALTAR_POS.x + Math.cos(a) * 3.15,
      z: ALTAR_POS.z + Math.sin(a) * 3.15,
      r: 0.56,
    };
  }),
];

export const CITY_COLLISION_CIRCLES: CityCircleObstacle[] = [
  { x: 0, z: -225.0, r: 3.45 },
  { x: 8.6, z: -209.0, r: 1.02 },
  { x: CITY_ALTAR_POS.x, z: CITY_ALTAR_POS.z, r: 1.1 },
  ...Array.from({ length: 4 }, (_, i) => {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    return {
      x: CITY_ALTAR_POS.x + Math.cos(a) * 3.45,
      z: CITY_ALTAR_POS.z + Math.sin(a) * 3.45,
      r: 0.6,
    };
  }),
  ...CITY_LAMP_COORDS.map(([x, z]) => ({ x, z, r: 0.48 })),
  ...CITY_GARDEN_TREES.map(([x, z]) => ({ x, z, r: 0.58 })),
];

export function resolveCityCollisions(x: number, z: number): [number, number] {
  let px = Math.max(-48.5, Math.min(48.5, x));
  let pz = Math.max(-284.0, Math.min(-192.0, z));

  for (const b of CITY_COLLISION_BOXES) {
    const dx = px - b.x;
    const dz = pz - b.z;
    const ox = b.hx - Math.abs(dx);
    const oz = b.hz - Math.abs(dz);
    if (ox > 0 && oz > 0) {
      if (ox < oz) {
        px += dx >= 0 ? ox : -ox;
      } else {
        pz += dz >= 0 ? oz : -oz;
      }
    }
  }

  for (const c of CITY_COLLISION_CIRCLES) {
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
    Math.max(-48.5, Math.min(48.5, px)),
    Math.max(-284.0, Math.min(-192.0, pz)),
  ];
}

// === OBSTÁCULOS DAS PARTES 1, 2 E 3 (SINCRONIZADOS COM MODELOS 3D) ===

export const ZONE2_CRYSTAL_SPECS: ReadonlyArray<readonly [number, number, number]> = [
  [-26, -38, 1.4],
  [26, -40, 1.5],
  [-28, -64, 1.7],
  [27, -68, 1.5],
  [-16, -80, 1.35],
  [16, -80, 1.35],
];

export const ZONE3_CRYSTAL_SPECS: ReadonlyArray<readonly [number, number, number]> = [
  [-38, -108, 1.65],
  [38, -108, 1.65],
  [-41, -138, 1.95],
  [41, -138, 1.95],
  [-39, -168, 1.85],
  [39, -168, 1.85],
];

export const ZONE3_PILLAR_SPECS: ReadonlyArray<readonly [number, number, number]> = [
  [-13, -112, 1.0],
  [13, -112, 1.0],
  [-15, -139, 1.15],
  [15, -139, 1.15],
  [-13, -165, 1.0],
  [13, -165, 1.0],
  [-31, -120, 1.2],
  [31, -120, 1.2],
  [-31, -158, 1.2],
  [31, -158, 1.2],
];

export const ZONE3_STUMP_SPECS: ReadonlyArray<
  readonly [number, number, number, number]
> = [
  [-18, -104, 1.15, 0.4],
  [22, -106, 1.0, 1.7],
  [-34, -102, 1.3, 2.5],
  [35, -116, 1.1, 0.9],
  [-23, -124, 1.25, 3.1],
  [25, -128, 0.95, 4.2],
  [-40, -126, 1.35, 1.1],
  [40, -148, 1.2, 2.8],
  [-26, -152, 1.05, 5.1],
  [24, -154, 1.3, 0.7],
  [-38, -162, 1.25, 3.9],
  [34, -172, 1.15, 2.1],
  [-19, -172, 1.1, 4.7],
  [18, -174, 1.3, 1.3],
  [-6, -168, 0.9, 5.6],
  [7, -118, 0.95, 2.4],
];

export const ZONE3_RUNESTONE_SPECS: ReadonlyArray<
  readonly [number, number, number, number, number]
> = [
  [-10, -106, 1.0, 0.35, 0],
  [21, -110, 1.15, -0.5, 1],
  [-29, -112, 1.2, 0.65, 2],
  [33, -124, 1.1, -0.8, 0],
  [-20, -130, 1.05, 0.2, 1],
  [20, -130, 1.05, -0.2, 2],
  [-37, -142, 1.25, 0.9, 0],
  [37, -142, 1.25, -0.9, 1],
  [-22, -162, 1.15, 0.45, 2],
  [22, -162, 1.15, -0.45, 0],
  [-33, -173, 1.2, 0.3, 1],
  [31, -173, 1.2, -0.3, 2],
  [-8, -177, 1.1, 0.1, 0],
  [8, -177, 1.1, -0.1, 1],
];

export const ZONE2_CIRCLE_OBSTACLES: CityCircleObstacle[] = [
  ...ZONE2_CRYSTAL_SPECS.map(([x, z, s]) => ({
    x,
    z,
    r: 0.62 * s + 0.38,
  })),
];

export const ZONE3_BOX_OBSTACLES: CityBoxObstacle[] = [
  ...ZONE3_PILLAR_SPECS.map(([x, z, s]) => ({
    x,
    z,
    hx: 0.78 * s + 0.38,
    hz: 0.78 * s + 0.38,
  })),
];

export const ZONE3_CIRCLE_OBSTACLES: CityCircleObstacle[] = [
  ...ZONE3_CRYSTAL_SPECS.map(([x, z, s]) => ({
    x,
    z,
    r: 0.65 * s + 0.38,
  })),
  ...ZONE3_STUMP_SPECS.map(([x, z, s]) => ({
    x,
    z,
    r: 0.85 * s + 0.35,
  })),
  ...ZONE3_RUNESTONE_SPECS.map(([x, z, s]) => ({
    x,
    z,
    r: 0.88 * s + 0.35,
  })),
];

export function resolveCircleList(
  x: number,
  z: number,
  circles: readonly CityCircleObstacle[],
  padding = 0,
): [number, number] {
  let px = x;
  let pz = z;
  for (const c of circles) {
    const r = c.r + padding;
    const dx = px - c.x;
    const dz = pz - c.z;
    const dist = Math.hypot(dx, dz);
    if (dist < r) {
      if (dist > 0.001) {
        px = c.x + (dx / dist) * r;
        pz = c.z + (dz / dist) * r;
      } else {
        pz = c.z + r;
      }
    }
  }
  return [px, pz];
}

export function resolveBoxList(
  x: number,
  z: number,
  boxes: readonly CityBoxObstacle[],
  padding = 0,
): [number, number] {
  let px = x;
  let pz = z;
  for (const b of boxes) {
    const hx = b.hx + padding;
    const hz = b.hz + padding;
    const dx = px - b.x;
    const dz = pz - b.z;
    const ox = hx - Math.abs(dx);
    const oz = hz - Math.abs(dz);
    if (ox > 0 && oz > 0) {
      if (ox < oz) px += dx >= 0 ? ox : -ox;
      else pz += dz >= 0 ? oz : -oz;
    }
  }
  return [px, pz];
}

export function resolveZone1ActorObstacles(
  x: number,
  z: number,
  actorRadiusExtra = 0,
): [number, number] {
  let [px, pz] = resolveCircleList(x, z, ALTAR_COLLISION_CIRCLES, actorRadiusExtra);
  [px, pz] = resolveCircleList(
    px,
    pz,
    [{ x: 11.5, z: 11.5, r: 0.72 }],
    actorRadiusExtra,
  );
  return [
    Math.max(-22.0, Math.min(22.0, px)),
    Math.max(-21.2, Math.min(20.5, pz)),
  ];
}

export function resolveZone2ActorObstacles(
  x: number,
  z: number,
  actorRadiusExtra = 0,
): [number, number] {
  let [px, pz] = resolveCircleList(
    x,
    z,
    ZONE2_CIRCLE_OBSTACLES,
    actorRadiusExtra,
  );
  [px, pz] = resolveCircleList(
    px,
    pz,
    [{ x: -12.5, z: -33.5, r: 0.72 }],
    actorRadiusExtra,
  );
  return [
    Math.max(-31.5, Math.min(31.5, px)),
    Math.max(-86.5, Math.min(-28.0, pz)),
  ];
}

export function resolveZone3ActorObstacles(
  x: number,
  z: number,
  actorRadiusExtra = 0,
): [number, number] {
  let [px, pz] = resolveBoxList(
    x,
    z,
    ZONE3_BOX_OBSTACLES,
    actorRadiusExtra,
  );
  [px, pz] = resolveCircleList(
    px,
    pz,
    ZONE3_CIRCLE_OBSTACLES,
    actorRadiusExtra,
  );
  [px, pz] = resolveCircleList(
    px,
    pz,
    [{ x: 13.0, z: -101.5, r: 0.72 }],
    actorRadiusExtra,
  );
  return [
    Math.max(-44.8, Math.min(44.8, px)),
    Math.max(-182.0, Math.min(-95.0, pz)),
  ];
}

// === COLISORES DO ESGOTO DA CIDADE (COMPARTILHADOS ENTRE CLIENTE 3D E SIMULAÇÃO) ===

export const SEWER_BOUNDS = {
  halfW: 12.0,
  halfD: 17.0,
  spawnX: 0,
  spawnZ: 12.2,
  spawnYaw: Math.PI,
  exitLadderX: 0,
  exitLadderZ: 15.0,
} as const;

export interface SewerStaticCollider {
  x: number;
  z: number;
  hx: number;
  hz: number;
  blocksProjectiles: boolean;
}

export const SEWER_STATIC_COLLIDERS: SewerStaticCollider[] = [
  // Trechos de água aberta do canal (bloqueiam caminhada, mas projéteis voam por cima)
  { x: 0, z: 6.1, hx: 2.58, hz: 4.35, blocksProjectiles: false },
  { x: 0, z: -5.8, hx: 2.58, hz: 4.05, blocksProjectiles: false },
  { x: 0, z: -14.3, hx: 2.58, hz: 1.55, blocksProjectiles: false },
  // 8 Pilares laterais
  ...[-12.0, -4.0, 4.0, 12.0].flatMap((pz) => [
    { x: -(SEWER_BOUNDS.halfW - 0.35), z: pz, hx: 0.55, hz: 0.55, blocksProjectiles: true },
    { x: SEWER_BOUNDS.halfW - 0.35, z: pz, hx: 0.55, hz: 0.55, blocksProjectiles: true },
  ]),
  // Aglomerados de musgo e cristais bioluminescentes
  ...[
    [-9.2, -13.5],
    [9.4, -14.0],
    [-9.6, 2.8],
    [9.2, -3.5],
    [8.8, 11.2],
  ].map(([mx, mz]) => ({
    x: mx,
    z: mz,
    hx: 0.65,
    hz: 0.65,
    blocksProjectiles: true,
  })),
  // Barris e caixas nas laterais
  ...[
    [-7.8, 7.6],
    [7.6, 7.4],
    [-8.2, -2.5],
    [7.8, -8.5],
    [-6.6, -13.8],
    [6.8, -13.6],
  ].map(([sx, sz]) => ({
    x: sx + 0.35,
    z: sz + 0.05,
    hx: 1.05,
    hz: 0.72,
    blocksProjectiles: true,
  })),
];

export function resolveSewerStaticCollisions(
  x: number,
  z: number,
  margin = 0.65,
): [number, number] {
  const minX = -SEWER_BOUNDS.halfW + margin;
  const maxX = SEWER_BOUNDS.halfW - margin;
  const minZ = -SEWER_BOUNDS.halfD + margin;
  const maxZ = SEWER_BOUNDS.halfD - margin;
  let px = Math.max(minX, Math.min(maxX, x));
  let pz = Math.max(minZ, Math.min(maxZ, z));

  for (const b of SEWER_STATIC_COLLIDERS) {
    const dx = px - b.x;
    const dz = pz - b.z;
    const ox = b.hx - Math.abs(dx);
    const oz = b.hz - Math.abs(dz);
    if (ox > 0 && oz > 0) {
      if (ox < oz) px += dx >= 0 ? ox : -ox;
      else pz += dz >= 0 ? oz : -oz;
    }
  }

  return [
    Math.max(minX, Math.min(maxX, px)),
    Math.max(minZ, Math.min(maxZ, pz)),
  ];
}

// === BAÚS DE TESOURO INTERATIVOS (ZONAS 1, 2, 3, 5, 6, 7 E ESGOTO) ===

export interface WorldChestSpec {
  id: string;
  zone: ZoneId;
  x: number;
  z: number;
  yaw: number;
  tier: 1 | 2 | 3;
  inSewer?: boolean;
}

export const WORLD_CHEST_SPECS: WorldChestSpec[] = [
  // Parte 1: Clareira
  { id: 'chest_z1_nw', zone: 1, x: -17.5, z: -13.5, yaw: 0.4, tier: 1 },
  { id: 'chest_z1_se', zone: 1, x: 17.0, z: 14.5, yaw: -0.7, tier: 1 },
  // Parte 2: Ruínas
  { id: 'chest_z2_w', zone: 2, x: -24.5, z: -52.0, yaw: Math.PI / 2, tier: 2 },
  { id: 'chest_z2_e', zone: 2, x: 25.0, z: -76.0, yaw: -Math.PI / 2, tier: 2 },
  // Parte 3: Cidadela Abissal
  { id: 'chest_z3_w', zone: 3, x: -34.0, z: -134.0, yaw: Math.PI / 2, tier: 3 },
  { id: 'chest_z3_e', zone: 3, x: 34.0, z: -162.0, yaw: -Math.PI / 2, tier: 3 },
  // Parte 5: Floresta Oeste
  { id: 'chest_z5_n', zone: 5, x: -116.0, z: -268.0, yaw: 0.5, tier: 2 },
  { id: 'chest_z5_c', zone: 5, x: -96.0, z: -239.5, yaw: Math.PI / 2, tier: 3 },
  // Parte 6: Floresta Norte
  { id: 'chest_z6_w', zone: 6, x: -30.0, z: -346.0, yaw: 0.35, tier: 3 },
  { id: 'chest_z6_e', zone: 6, x: 26.0, z: -315.0, yaw: -0.5, tier: 2 },
  // Parte 7: Floresta Leste
  { id: 'chest_z7_s', zone: 7, x: 112.0, z: -214.0, yaw: -0.45, tier: 2 },
  { id: 'chest_z7_n', zone: 7, x: 96.0, z: -239.5, yaw: -Math.PI / 2, tier: 3 },
  // Esgoto da Cidade
  { id: 'chest_sewer_w', zone: 4, x: -9.8, z: -8.0, yaw: Math.PI / 2, tier: 2, inSewer: true },
  { id: 'chest_sewer_e', zone: 4, x: 9.8, z: -12.2, yaw: -Math.PI / 2, tier: 3, inSewer: true },
];

// === BLOQUEIO DE PROJÉTEIS POR OBSTÁCULOS ESTÁTICOS ===

export interface ObstacleCheckContext {
  inSewer?: boolean;
  zone2Unlocked: boolean;
  zone3Unlocked: boolean;
  zone4Unlocked: boolean;
}

export function pointHitsStaticObstacle(
  x: number,
  z: number,
  orbRadius: number,
  ctx: ObstacleCheckContext,
): boolean {
  const pad = Math.max(0.08, orbRadius * 0.45);

  if (ctx.inSewer) {
    if (
      Math.abs(x) >= SEWER_BOUNDS.halfW - 0.15 ||
      Math.abs(z) >= SEWER_BOUNDS.halfD - 0.15
    ) {
      return true;
    }
    for (const c of SEWER_STATIC_COLLIDERS) {
      if (!c.blocksProjectiles) continue;
      if (
        Math.abs(x - c.x) <= c.hx + pad &&
        Math.abs(z - c.z) <= c.hz + pad
      ) {
        return true;
      }
    }
    return false;
  }

  // Barreiras fechadas e pontes estreitas entre zonas
  if (z > 22.4) return true;
  if (z > -22.0 && Math.abs(x) > 23.6) return true;
  if (z <= -21.2 && z >= -28.0) {
    if (!ctx.zone2Unlocked && Math.abs(x) <= 6.2) return true;
    if (Math.abs(x) > 4.1) return true;
  }
  if (z <= -27.5 && z >= -87.0 && Math.abs(x) > 33.8) return true;
  if (z <= -86.5 && z >= -95.0) {
    if (!ctx.zone3Unlocked && Math.abs(x) <= 6.5) return true;
    if (Math.abs(x) > 4.5) return true;
  }
  if (z <= -94.5 && z >= -182.5 && Math.abs(x) > 46.8) return true;
  if (z <= -182.0 && z >= -192.0) {
    if (!ctx.zone4Unlocked && Math.abs(x) <= 6.5) return true;
    if (Math.abs(x) > 4.6) return true;
  }

  const zone = getZoneFromCoords(x, z);

  if (zone === 1) {
    for (const c of ALTAR_COLLISION_CIRCLES) {
      const r = Math.max(0.32, c.r - 0.2) + pad;
      if (Math.hypot(x - c.x, z - c.z) <= r) return true;
    }
    return false;
  }

  if (zone === 2) {
    for (const c of ZONE2_CIRCLE_OBSTACLES) {
      const r = Math.max(0.35, c.r - 0.25) + pad;
      if (Math.hypot(x - c.x, z - c.z) <= r) return true;
    }
    return false;
  }

  if (zone === 3) {
    for (const b of ZONE3_BOX_OBSTACLES) {
      const hx = Math.max(0.35, b.hx - 0.25) + pad;
      const hz = Math.max(0.35, b.hz - 0.25) + pad;
      if (Math.abs(x - b.x) <= hx && Math.abs(z - b.z) <= hz) return true;
    }
    for (const c of ZONE3_CIRCLE_OBSTACLES) {
      const r = Math.max(0.35, c.r - 0.25) + pad;
      if (Math.hypot(x - c.x, z - c.z) <= r) return true;
    }
    return false;
  }

  if (zone === 4) {
    // Muralhas externas da cidade (preservando vãos dos portões Sul, Oeste, Norte e Leste)
    for (const [wx, wz, ww, wd] of CITY_WALL_SEGMENTS) {
      if (
        Math.abs(x - wx) <= ww * 0.5 + pad &&
        Math.abs(z - wz) <= wd * 0.5 + pad
      ) {
        return true;
      }
    }
    for (const b of CITY_COLLISION_BOXES) {
      const hx = Math.max(0.3, b.hx - 0.22) + pad;
      const hz = Math.max(0.3, b.hz - 0.22) + pad;
      if (Math.abs(x - b.x) <= hx && Math.abs(z - b.z) <= hz) return true;
    }
    for (const c of CITY_COLLISION_CIRCLES) {
      const r = Math.max(0.28, c.r - 0.22) + pad;
      if (Math.hypot(x - c.x, z - c.z) <= r) return true;
    }
    return false;
  }

  // Florestas 5, 6 e 7
  const fZone = zone as 5 | 6 | 7;
  const b = FOREST_ZONE_BOUNDS[fZone];
  if (x < b.minX - 0.5 || x > b.maxX + 0.5 || z < b.minZ - 0.5 || z > b.maxZ + 0.5) {
    // Permite projéteis atravessarem a abertura dos portões rumo à cidade
    const inWestGate = fZone === 5 && x >= b.maxX && Math.abs(z - -231.75) <= 2.85;
    const inEastGate = fZone === 7 && x <= b.minX && Math.abs(z - -231.75) <= 2.85;
    const inNorthGate = fZone === 6 && z >= b.maxZ && Math.abs(x - 9.3) <= 2.85;
    if (!inWestGate && !inEastGate && !inNorthGate) return true;
  }

  for (const box of FOREST_PROP_DATA.boxObstacles[fZone]) {
    const hx = Math.max(0.25, box.hx - 0.18) + pad;
    const hz = Math.max(0.25, box.hz - 0.18) + pad;
    if (Math.abs(x - box.x) <= hx && Math.abs(z - box.z) <= hz) return true;
  }
  for (const c of FOREST_PROP_DATA.circleObstacles[fZone]) {
    const r = Math.max(0.25, c.r - 0.22) + pad;
    if (Math.hypot(x - c.x, z - c.z) <= r) return true;
  }

  return false;
}

export function pointHitsTallWall(
  x: number,
  z: number,
  ctx: ObstacleCheckContext,
): boolean {
  if (ctx.inSewer) {
    return (
      Math.abs(x) >= SEWER_BOUNDS.halfW - 0.55 ||
      Math.abs(z) >= SEWER_BOUNDS.halfD - 0.55
    );
  }

  // Limites externos e barreiras trancadas entre zonas são paredes grandes intransponíveis
  if (z > 20.5) return true;
  if (z > -21.2 && Math.abs(x) > 22.0) return true;
  if (z <= -21.2 && z >= -28.0) {
    if (!ctx.zone2Unlocked) return true;
    if (Math.abs(x) > 3.6) return true;
  }
  if (z <= -28.0 && z >= -86.5 && Math.abs(x) > 31.5) return true;
  if (z <= -86.5 && z >= -95.0) {
    if (!ctx.zone3Unlocked) return true;
    if (Math.abs(x) > 4.0) return true;
  }
  if (z <= -95.0 && z >= -182.0 && Math.abs(x) > 44.8) return true;
  if (z <= -182.0 && z >= -192.0) {
    if (!ctx.zone4Unlocked) return true;
    if (Math.abs(x) > 4.1) return true;
  }

  const zone = getZoneFromCoords(x, z);
  if (zone === 4) {
    for (const [wx, wz, ww, wd] of CITY_WALL_SEGMENTS) {
      if (
        Math.abs(x - wx) <= ww * 0.5 + 0.35 &&
        Math.abs(z - wz) <= wd * 0.5 + 0.35
      ) {
        return true;
      }
    }
    // Edifícios / casas de 1-2 andares da cidade são paredes grandes
    for (const h of CITY_HOUSE_SPECS) {
      if (
        Math.abs(x - h.x) <= h.w * 0.5 + 0.35 &&
        Math.abs(z - h.z) <= h.d * 0.5 + 0.35
      ) {
        return true;
      }
    }
    if (x < CITY_BOUNDS.minX && !inWestGateOpening(z)) return true;
    if (x > CITY_BOUNDS.maxX && !inEastGateOpening(z)) return true;
    if (z < CITY_BOUNDS.minZ && !inNorthGateOpening(x)) return true;
    return false;
  }

  if (zone === 5 || zone === 6 || zone === 7) {
    const b = FOREST_ZONE_BOUNDS[zone];
    if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) {
      const inWestGate = zone === 5 && x >= b.maxX && inWestGateOpening(z);
      const inEastGate = zone === 7 && x <= b.minX && inEastGateOpening(z);
      const inNorthGate = zone === 6 && z >= b.maxZ && inNorthGateOpening(x);
      if (!inWestGate && !inEastGate && !inNorthGate) return true;
    }
  }

  return false;
}

export function resolveTaigaLeapTrajectory(
  startX: number,
  startZ: number,
  targetX: number,
  targetZ: number,
  ctx: ObstacleCheckContext,
  constrainLanding: (prevX: number, prevZ: number, landX: number, landZ: number) => [number, number],
): [number, number] {
  const steps = 16;
  let lastValidX = startX;
  let lastValidZ = startZ;

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const px = startX + (targetX - startX) * t;
    const pz = startZ + (targetZ - startZ) * t;
    if (pointHitsTallWall(px, pz, ctx)) {
      break;
    }
    lastValidX = px;
    lastValidZ = pz;
  }

  // Garante que não aterrisse dentro de um obstáculo baixo (empurra para a borda segura)
  const [safeX, safeZ] = constrainLanding(
    lastValidX,
    lastValidZ,
    lastValidX,
    lastValidZ,
  );
  return [safeX, safeZ];
}
