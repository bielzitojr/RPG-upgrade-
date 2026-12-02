import { CITY_NPC_SPECS } from './cityNpcs';
import { CityBuildingKind } from './rustEngineBridge';

export interface CityBuildingMeta {
  id: string;
  specIndex: number;
  name: string;
  kind: CityBuildingKind;
  district: 'comercial' | 'civico' | 'residencial_oeste' | 'residencial_leste';
  doorX: number;
  doorZ: number;
  exitX: number;
  exitZ: number;
  exitYaw: number;
  residents: string[];
}

export const CITY_BUILDING_ROSTER: readonly CityBuildingMeta[] = [
  // === ÁREA COMERCIAL · RUA DO COMÉRCIO & PRAÇA DO MERCADO ===
  {
    id: 'b0_padaria',
    specIndex: 0,
    name: 'Padaria Pão Dourado',
    kind: 'padaria',
    district: 'comercial',
    doorX: -25.93,
    doorZ: -206.35,
    exitX: -25.93,
    exitZ: -207.45,
    exitYaw: Math.PI,
    residents: ['city_baker'],
  },
  {
    id: 'b1_ferreiro',
    specIndex: 1,
    name: 'Forja do Mestre Torin',
    kind: 'ferreiro',
    district: 'comercial',
    doorX: -16.52,
    doorZ: -206.35,
    exitX: -16.52,
    exitZ: -207.45,
    exitYaw: Math.PI,
    residents: ['city_blacksmith'],
  },
  {
    id: 'b2_taverna',
    specIndex: 2,
    name: 'Taverna Caneca Cheia',
    kind: 'taverna',
    district: 'comercial',
    doorX: 15.5,
    doorZ: -206.35,
    exitX: 15.5,
    exitZ: -207.45,
    exitYaw: Math.PI,
    residents: ['city_innkeeper', 'walk_royal_courier'],
  },
  {
    id: 'b3_oficina',
    specIndex: 3,
    name: 'Oficina de Carpintaria',
    kind: 'oficina',
    district: 'comercial',
    doorX: 29.72,
    doorZ: -206.35,
    exitX: 29.72,
    exitZ: -207.45,
    exitYaw: Math.PI,
    residents: ['city_artisan'],
  },
  {
    id: 'b4_mercado',
    specIndex: 4,
    name: 'Mercado Central',
    kind: 'mercado',
    district: 'comercial',
    doorX: -19.05,
    doorZ: -224.5,
    exitX: -17.95,
    exitZ: -224.5,
    exitYaw: Math.PI / 2,
    residents: ['city_market_hall_clerk', 'walk_market_merchant'],
  },
  {
    id: 'b5_alquimista',
    specIndex: 5,
    name: 'Empório Alquímico de Lyra',
    kind: 'alquimista',
    district: 'comercial',
    doorX: 19.25,
    doorZ: -221.5,
    exitX: 18.15,
    exitZ: -221.5,
    exitYaw: -Math.PI / 2,
    residents: ['city_alchemist_master', 'city_stall_potion_vendor'],
  },
  {
    id: 'b6_herbalista',
    specIndex: 6,
    name: 'Estufa da Herborista',
    kind: 'herbalista',
    district: 'comercial',
    doorX: 19.55,
    doorZ: -230.5,
    exitX: 18.45,
    exitZ: -230.5,
    exitYaw: -Math.PI / 2,
    residents: ['city_herbalist_keeper', 'walk_herbalist_gatherer'],
  },

  // === PRAÇA REAL & DISTRITO CÍVICO-ARCANO ===
  {
    id: 'b7_biblioteca',
    specIndex: 7,
    name: 'Biblioteca Real',
    kind: 'biblioteca',
    district: 'civico',
    doorX: -17.15,
    doorZ: -253.5,
    exitX: -16.05,
    exitZ: -253.5,
    exitYaw: Math.PI / 2,
    residents: ['city_librarian', 'npc_p2'],
  },
  {
    id: 'b8_torre_mago',
    specIndex: 8,
    name: 'Torre do Arquimago',
    kind: 'torre_mago',
    district: 'civico',
    doorX: 17.45,
    doorZ: -253.5,
    exitX: 16.35,
    exitZ: -253.5,
    exitYaw: -Math.PI / 2,
    residents: ['city_archmage', 'walk_mage_apprentice'],
  },
  {
    id: 'b9_templo',
    specIndex: 9,
    name: 'Templo da Luz Serena',
    kind: 'templo',
    district: 'civico',
    doorX: -18.5,
    doorZ: -269.85,
    exitX: -18.5,
    exitZ: -268.75,
    exitYaw: 0,
    residents: ['city_temple_priestess'],
  },
  {
    id: 'b10_observatorio',
    specIndex: 10,
    name: 'Observatório Astral',
    kind: 'observatorio',
    district: 'civico',
    doorX: 0.0,
    doorZ: -271.25,
    exitX: 0.0,
    exitZ: -270.15,
    exitYaw: 0,
    residents: ['walk_astronomer'],
  },
  {
    id: 'b11_guilda',
    specIndex: 11,
    name: 'Quartel da Guilda',
    kind: 'guilda',
    district: 'civico',
    doorX: 18.5,
    doorZ: -269.85,
    exitX: 18.5,
    exitZ: -268.75,
    exitYaw: 0,
    residents: ['city_guild_captain', 'npc_p1', 'npc_p3'],
  },

  // === BAIRRO RESIDENCIAL OESTE ===
  {
    id: 'b12_casa_oeste_1',
    specIndex: 12,
    name: 'Casa da Rua do Pomar, 1',
    kind: 'casa',
    district: 'residencial_oeste',
    doorX: -37.75,
    doorZ: -208.0,
    exitX: -36.85,
    exitZ: -208.0,
    exitYaw: Math.PI / 2,
    residents: ['city_stall_fruit_vendor'],
  },
  {
    id: 'b13_casa_nobre_oeste_1',
    specIndex: 13,
    name: 'Solar Oeste das Flores',
    kind: 'casa_nobre',
    district: 'residencial_oeste',
    doorX: -37.55,
    doorZ: -223.5,
    exitX: -36.65,
    exitZ: -223.5,
    exitYaw: Math.PI / 2,
    residents: ['city_fountain_chat_b', 'walk_west_noble'],
  },
  {
    id: 'b14_casa_oeste_2',
    specIndex: 14,
    name: 'Casa da Alameda Oeste, 2',
    kind: 'casa',
    district: 'residencial_oeste',
    doorX: -37.75,
    doorZ: -240.0,
    exitX: -36.85,
    exitZ: -240.0,
    exitYaw: Math.PI / 2,
    residents: ['city_fountain_chat_a', 'walk_fountain_stroller'],
  },
  {
    id: 'b15_casa_nobre_oeste_2',
    specIndex: 15,
    name: 'Residência do Capitão Valen',
    kind: 'casa_nobre',
    district: 'residencial_oeste',
    doorX: -37.55,
    doorZ: -256.0,
    exitX: -36.65,
    exitZ: -256.0,
    exitYaw: Math.PI / 2,
    residents: ['city_gate_guard_w'],
  },
  {
    id: 'b16_casa_oeste_3',
    specIndex: 16,
    name: 'Casa do Mirante Oeste, 3',
    kind: 'casa',
    district: 'residencial_oeste',
    doorX: -37.75,
    doorZ: -271.5,
    exitX: -36.85,
    exitZ: -271.5,
    exitYaw: Math.PI / 2,
    residents: ['walk_avenue_patrol'],
  },

  // === BAIRRO RESIDENCIAL LESTE ===
  {
    id: 'b17_casa_leste_1',
    specIndex: 17,
    name: 'Casa da Rua da Forja, 1',
    kind: 'casa',
    district: 'residencial_leste',
    doorX: 37.75,
    doorZ: -208.0,
    exitX: 36.85,
    exitZ: -208.0,
    exitYaw: -Math.PI / 2,
    residents: ['city_stall_weapon_vendor'],
  },
  {
    id: 'b18_casa_nobre_leste_1',
    specIndex: 18,
    name: 'Solar da Vigília Leste',
    kind: 'casa_nobre',
    district: 'residencial_leste',
    doorX: 37.55,
    doorZ: -223.5,
    exitX: 36.65,
    exitZ: -223.5,
    exitYaw: -Math.PI / 2,
    residents: ['city_gate_guard_e'],
  },
  {
    id: 'b19_casa_leste_2',
    specIndex: 19,
    name: 'Casa da Alameda Leste, 2',
    kind: 'casa',
    district: 'residencial_leste',
    doorX: 37.75,
    doorZ: -240.0,
    exitX: 36.85,
    exitZ: -240.0,
    exitYaw: -Math.PI / 2,
    residents: ['walk_plaza_citizen'],
  },
  {
    id: 'b20_casa_nobre_leste_2',
    specIndex: 20,
    name: 'Solar dos Sentinelas',
    kind: 'casa_nobre',
    district: 'residencial_leste',
    doorX: 37.55,
    doorZ: -256.0,
    exitX: 36.65,
    exitZ: -256.0,
    exitYaw: -Math.PI / 2,
    residents: ['walk_royal_square_patrol'],
  },
  {
    id: 'b21_casa_leste_3',
    specIndex: 21,
    name: 'Casa dos Teares Leste, 3',
    kind: 'casa',
    district: 'residencial_leste',
    doorX: 37.75,
    doorZ: -271.5,
    exitX: 36.85,
    exitZ: -271.5,
    exitYaw: -Math.PI / 2,
    residents: ['city_stall_fabric_vendor'],
  },
];

export const NPC_HOME_BUILDING: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  for (const building of CITY_BUILDING_ROSTER) {
    for (const npcId of building.residents) {
      map[npcId] = building.id;
    }
  }
  return map;
})();

const BUILDING_BY_ID = new Map<string, CityBuildingMeta>(
  CITY_BUILDING_ROSTER.map((b) => [b.id, b]),
);

const CITY_SPEC_BY_ID = new Map(CITY_NPC_SPECS.map((s) => [s.id, s]));

export function getBuildingById(id: string): CityBuildingMeta | undefined {
  return BUILDING_BY_ID.get(id);
}

export function getNpcHomeBuildingId(npcId: string): string {
  return NPC_HOME_BUILDING[npcId] ?? 'b12_casa_oeste_1';
}

export function getCityNpcSpawnSpec(npcId: string) {
  return CITY_SPEC_BY_ID.get(npcId);
}

export function findNearestBuildingDoor(
  x: number,
  z: number,
  maxDist = 2.55,
): CityBuildingMeta | null {
  if (z > -196.0) return null;
  let best: CityBuildingMeta | null = null;
  let bestDist = maxDist;
  for (let i = 0; i < CITY_BUILDING_ROSTER.length; i++) {
    const b = CITY_BUILDING_ROSTER[i];
    const d = Math.hypot(x - b.doorX, z - b.doorZ);
    if (d <= bestDist) {
      bestDist = d;
      best = b;
    }
  }
  return best;
}

export const OWNER_NEARBY_DOOR_RADIUS = 6.5;

export interface ResidentOutdoorSnapshot {
  id: string;
  x: number;
  z: number;
  atHomeInside: boolean;
}

export interface BuildingEntryOccupancy {
  presentIds: Set<string>;
  accompaniedIds: Set<string>;
}

export function selectResidentsEnteringBuilding(
  building: CityBuildingMeta,
  playerX: number,
  playerZ: number,
  residentsState: ReadonlyArray<ResidentOutdoorSnapshot>,
  nearbyRadius = OWNER_NEARBY_DOOR_RADIUS,
): BuildingEntryOccupancy {
  const presentIds = new Set<string>();
  const accompaniedIds = new Set<string>();
  const residentSet = new Set(building.residents);
  const byId = new Map<string, ResidentOutdoorSnapshot>();

  for (let i = 0; i < residentsState.length; i++) {
    const snap = residentsState[i];
    if (snap.atHomeInside && residentSet.has(snap.id)) {
      presentIds.add(snap.id);
    }
    byId.set(snap.id, snap);
  }

  for (const resId of residentSet) {
    const snap = byId.get(resId);
    if (!snap || snap.atHomeInside) continue;
    const distDoor = Math.hypot(snap.x - building.doorX, snap.z - building.doorZ);
    const distPlayer = Math.hypot(snap.x - playerX, snap.z - playerZ);
    if (distDoor <= nearbyRadius || distPlayer <= nearbyRadius) {
      presentIds.add(resId);
      accompaniedIds.add(resId);
    }
  }

  return { presentIds, accompaniedIds };
}

