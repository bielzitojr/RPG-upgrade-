import { CityNpcSpawnSpec } from '../cityNpcs';
import {
  CITY_GATE_EAST,
  CITY_GATE_NORTH,
  CITY_GATE_WEST,
  CITY_WALL_SEGMENTS,
  FOREST_PROP_DATA,
} from '../forestZones';
import {
  ALTAR_POS,
  BARRIER2_POS,
  BARRIER3_POS,
  BARRIER_POS,
  CITY_ALTAR_POS,
  CITY_GARDEN_TREES,
  CITY_HOUSE_SPECS,
  CITY_LAMP_COORDS,
  CITY_STALL_SPECS,
} from '../rustEngineBridge';
import { ZoneId } from '../types';
import {
  PvaConcealmentZone,
  PvaLightSource,
  PvaObstacle,
  PvaSpeciesId,
  PvaTemperament,
} from './pvaTypes';

export interface StaticWorldPvaData {
  obstacles: PvaObstacle[];
  lights: PvaLightSource[];
  concealmentZones: PvaConcealmentZone[];
}

export function buildStaticWorldPvaData(
  treePositions: ReadonlyArray<readonly [number, number, ZoneId]>,
  barrierStates: {
    zone2Unlocked: boolean;
    zone3Unlocked: boolean;
    zone4Unlocked: boolean;
  },
): StaticWorldPvaData {
  const obstacles: PvaObstacle[] = [];
  const lights: PvaLightSource[] = [];
  const concealmentZones: PvaConcealmentZone[] = [];

  // 1. Construções da Cidade (Parte 4)
  CITY_HOUSE_SPECS.forEach((h, i) => {
    const wallHeight = h.floors === 2 ? 6.8 : 4.2;
    const rotated = Math.abs(Math.sin(h.yaw)) > 0.7;
    obstacles.push({
      id: `city_house_${i}_${h.kind}`,
      kind: 'aabb',
      x: h.x,
      z: h.z,
      hx: (rotated ? h.d : h.w) * 0.5,
      hz: (rotated ? h.w : h.d) * 0.5,
      minY: 0,
      maxY: wallHeight,
      opaque: true,
      transmission: 0,
      label: h.kind,
    });
  });

  // 2. Barracas do Mercado (altura parcial até toldo ~2.6m)
  CITY_STALL_SPECS.forEach((s, i) => {
    const rotated = Math.abs(Math.sin(s.yaw)) > 0.85;
    obstacles.push({
      id: `city_stall_${i}_${s.theme}`,
      kind: 'aabb',
      x: s.x,
      z: s.z,
      hx: rotated ? 1.25 : 1.65,
      hz: rotated ? 1.65 : 1.5,
      minY: 0.75, // balcão e cobertura bloqueiam tronco/cabeça, pernas/frestas podem vazar
      maxY: 2.7,
      opaque: true,
      transmission: 0,
      label: `Barraca (${s.theme})`,
    });
  });

  // 3. Muralhas e Torres da Cidade (com portões Sul, Oeste, Norte e Leste)
  CITY_WALL_SEGMENTS.forEach(([wx, wz, ww, wd], i) => {
    obstacles.push({
      id: `city_wall_${i}`,
      kind: 'aabb',
      x: wx,
      z: wz,
      hx: ww * 0.5,
      hz: wd * 0.5,
      minY: 0,
      maxY: 3.9,
      opaque: true,
      transmission: 0,
      label: 'Muralha',
    });
  });

  // Torres do portão sul
  [-6.2, 6.2].forEach((tx, idx) => {
    obstacles.push({
      id: `city_gate_tower_${idx}`,
      kind: 'aabb',
      x: tx,
      z: -194.2,
      hx: 1.85,
      hz: 1.85,
      minY: 0,
      maxY: 7.5,
      opaque: true,
      transmission: 0,
      label: 'Torre do Portão',
    });
  });

  // Pilares dos portões Oeste, Norte e Leste
  [
    ...CITY_GATE_WEST.pillars.map(([px, pz], idx) => ({ id: `gate_w_${idx}`, x: px, z: pz, hx: 1.4, hz: 1.1 })),
    ...CITY_GATE_EAST.pillars.map(([px, pz], idx) => ({ id: `gate_e_${idx}`, x: px, z: pz, hx: 1.4, hz: 1.1 })),
    ...CITY_GATE_NORTH.pillars.map(([px, pz], idx) => ({ id: `gate_n_${idx}`, x: px, z: pz, hx: 1.1, hz: 1.4 })),
  ].forEach((p) => {
    obstacles.push({
      id: p.id,
      kind: 'aabb',
      x: p.x,
      z: p.z,
      hx: p.hx,
      hz: p.hz,
      minY: 0,
      maxY: 5.5,
      opaque: true,
      transmission: 0,
      label: 'Pilar do Portão',
    });
  });

  // Fonte da Praça Central (x=0, z=-225): bacia sólida até 0.72m e haste central até 2.4m
  obstacles.push({
    id: 'city_fountain_basin',
    kind: 'cylinder',
    x: 0,
    z: -225,
    r: 3.15,
    minY: 0,
    maxY: 0.72,
    opaque: true,
    transmission: 0,
    label: 'Bacia da Fonte',
  });
  obstacles.push({
    id: 'city_fountain_pillar',
    kind: 'cylinder',
    x: 0,
    z: -225,
    r: 0.75,
    minY: 0.7,
    maxY: 2.5,
    opaque: true,
    transmission: 0,
    label: 'Coluna da Fonte',
  });

  // Altar da Clareira e Santuário da Cidade
  obstacles.push({
    id: 'altar_pedestal',
    kind: 'cylinder',
    x: ALTAR_POS.x,
    z: ALTAR_POS.z,
    r: 0.95,
    minY: 0,
    maxY: 1.65,
    opaque: true,
    transmission: 0,
    label: 'Altar',
  });
  obstacles.push({
    id: 'city_altar_pedestal',
    kind: 'cylinder',
    x: CITY_ALTAR_POS.x,
    z: CITY_ALTAR_POS.z,
    r: 1.0,
    minY: 0,
    maxY: 1.9,
    opaque: true,
    transmission: 0,
    label: 'Santuário',
  });

  // Pilares de Obsidiana (Parte 3)
  const z3Pillars: ReadonlyArray<readonly [number, number, number]> = [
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
  z3Pillars.forEach(([ox, oz, s], idx) => {
    obstacles.push({
      id: `z3_pillar_${idx}`,
      kind: 'aabb',
      x: ox,
      z: oz,
      hx: 0.65 * s,
      hz: 0.65 * s,
      minY: 0,
      maxY: 4.2 * s,
      opaque: true,
      transmission: 0,
      label: 'Obelisco',
    });
  });

  // Árvores (troncos sólidos, copas translúcidas com baixa transmissão)
  treePositions.forEach(([tx, tz, zone], i) => {
    const scale = (zone === 3 ? 1.05 : 0.86) + ((i * 37) % 10) * 0.03;
    obstacles.push({
      id: `tree_trunk_${i}`,
      kind: 'cylinder',
      x: tx,
      z: tz,
      r: 0.42 * scale,
      minY: 0,
      maxY: 2.0 * scale,
      opaque: true,
      transmission: 0,
      label: 'Tronco',
    });
    if (zone === 1 || zone === 4 || zone >= 5) {
      concealmentZones.push({
        id: `tree_foliage_${i}`,
        x: tx,
        y: 0,
        z: tz,
        radius: 1.85 * scale,
        height: 1.75,
        concealmentFactor: 0.42,
        smokeDensity: 0,
      });
    }
  });

  // Rochas das florestas (Partes 5, 6 e 7) como obstáculos opacos baixos
  FOREST_PROP_DATA.rocks.forEach((rock, i) => {
    obstacles.push({
      id: `forest_rock_${i}`,
      kind: 'cylinder',
      x: rock.x,
      z: rock.z,
      r: rock.radius,
      minY: 0,
      maxY: rock.height,
      opaque: true,
      transmission: 0,
      label: 'Rocha Florestal',
    });
  });

  // Árvores dos jardins residenciais na Cidade (tronco sólido + copa translúcida)
  CITY_GARDEN_TREES.forEach(([tx, tz], i) => {
    obstacles.push({
      id: `city_garden_trunk_${i}`,
      kind: 'cylinder',
      x: tx,
      z: tz,
      r: 0.4,
      minY: 0,
      maxY: 1.9,
      opaque: true,
      transmission: 0,
      label: 'Árvore Residencial',
    });
    concealmentZones.push({
      id: `city_garden_foliage_${i}`,
      x: tx,
      y: 0,
      z: tz,
      radius: 1.75,
      height: 1.65,
      concealmentFactor: 0.38,
      smokeDensity: 0,
    });
  });

  // Jardim do Herbalista na Cidade (ocultação vegetal leve)
  concealmentZones.push({
    id: 'city_herbalist_garden',
    x: 20.5,
    y: 0,
    z: -230.5,
    radius: 3.4,
    height: 1.25,
    concealmentFactor: 0.35,
    smokeDensity: 0,
  });

  // Barreiras mágicas quando trancadas (parcialmente translúcidas)
  if (!barrierStates.zone2Unlocked) {
    obstacles.push({
      id: 'barrier_z2',
      kind: 'aabb',
      x: BARRIER_POS.x,
      z: BARRIER_POS.z,
      hx: 4.6,
      hz: 0.4,
      minY: 0,
      maxY: 3.4,
      opaque: false,
      transmission: 0.55,
    });
  }
  if (!barrierStates.zone3Unlocked) {
    obstacles.push({
      id: 'barrier_z3',
      kind: 'aabb',
      x: BARRIER2_POS.x,
      z: BARRIER2_POS.z,
      hx: 4.6,
      hz: 0.4,
      minY: 0,
      maxY: 3.4,
      opaque: false,
      transmission: 0.55,
    });
  }
  if (!barrierStates.zone4Unlocked) {
    obstacles.push({
      id: 'barrier_z4',
      kind: 'aabb',
      x: BARRIER3_POS.x,
      z: BARRIER3_POS.z,
      hx: 4.6,
      hz: 0.4,
      minY: 0,
      maxY: 3.4,
      opaque: false,
      transmission: 0.55,
    });
  }

  // Fontes de luz reais do mundo
  CITY_LAMP_COORDS.forEach(([lx, lz], i) => {
    lights.push({
      id: `city_lamp_${i}`,
      x: lx,
      y: 3.1,
      z: lz,
      intensity: 0.92,
      radius: 13.5,
      castOcclusion: true,
      active: true,
    });
  });

  // Tochas do portão, cristais da fonte e altares
  lights.push(
    {
      id: 'gate_torch_l',
      x: -4.5,
      y: 3.1,
      z: -193.0,
      intensity: 0.95,
      radius: 13.0,
      castOcclusion: true,
      active: true,
    },
    {
      id: 'gate_torch_r',
      x: 4.5,
      y: 3.1,
      z: -193.0,
      intensity: 0.95,
      radius: 13.0,
      castOcclusion: true,
      active: true,
    },
    {
      id: 'fountain_glow',
      x: 0,
      y: 2.5,
      z: -225,
      intensity: 0.88,
      radius: 14.0,
      castOcclusion: true,
      active: true,
    },
    {
      id: 'altar_glow',
      x: ALTAR_POS.x,
      y: 2.1,
      z: ALTAR_POS.z,
      intensity: 0.95,
      radius: 12.0,
      castOcclusion: true,
      active: true,
    },
    {
      id: 'city_sanctuary_glow',
      x: CITY_ALTAR_POS.x,
      y: 2.5,
      z: CITY_ALTAR_POS.z,
      intensity: 1.05,
      radius: 16.0,
      castOcclusion: true,
      active: true,
    },
  );

  return { obstacles, lights, concealmentZones };
}

export function resolveCityNpcPvaProfile(spec: CityNpcSpawnSpec): {
  speciesId: PvaSpeciesId;
  temperament: PvaTemperament;
  distractionAmount: number;
} {
  const role = spec.visual.role;
  let speciesId: PvaSpeciesId = 'human';
  let temperament: PvaTemperament = 'civilian';

  if (role === 'guard') {
    speciesId = 'human_guard';
    temperament = 'guardian';
  } else if (role === 'mage' || role === 'scholar' || role === 'alchemist' || role === 'priest') {
    speciesId = 'human_mage';
    temperament = 'scholar';
  } else if (
    role === 'merchant' ||
    role === 'blacksmith' ||
    role === 'baker' ||
    role === 'innkeeper' ||
    role === 'artisan' ||
    role === 'herbalist'
  ) {
    speciesId = 'human';
    temperament = 'merchant';
  }

  let distractionAmount = 0.08;
  switch (spec.idleStyle) {
    case 'hammer':
    case 'pray':
      distractionAmount = 0.45;
      break;
    case 'read':
    case 'brew':
      distractionAmount = 0.34;
      break;
    case 'chat':
    case 'toast':
      distractionAmount = 0.25;
      break;
    case 'guard':
      distractionAmount = 0.0;
      break;
    default:
      distractionAmount = 0.1;
  }

  return { speciesId, temperament, distractionAmount };
}
