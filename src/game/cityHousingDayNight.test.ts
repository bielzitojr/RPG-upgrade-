import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  CITY_BUILDING_ROSTER,
  OWNER_NEARBY_DOOR_RADIUS,
  findNearestBuildingDoor,
  getBuildingById,
  getNpcHomeBuildingId,
  selectResidentsEnteringBuilding,
} from './cityBuildingRoster';
import {
  buildInteriorScene,
  disposeInteriorScene,
  resolveInteriorCollisions,
  updateInteriorScene,
} from './cityInteriors';
import {
  CITY_SEWER_ENTRANCE,
  buildCitySewerEntranceProp,
  buildSewerScene,
  disposeSewerScene,
  isNearCitySewerEntrance,
  resolveSewerCollisions,
  updateSewerScene,
} from './citySewer';
import { CITY_NPC_SPECS } from './cityNpcs';
import { evaluateDayNightCycle, presetToTimeOfDay } from './dayNightCycle';
import {
  CITY_GATE_EAST,
  CITY_GATE_NORTH,
  CITY_GATE_WEST,
  FOREST_PROP_DATA,
  FOREST_ZONE_BOUNDS,
  getZoneFromCoords,
  resolveSingleForestCollisions,
} from './forestZones';
import {
  CITY_HOUSE_SPECS,
  RustMirroredGameWorld,
  resolveCityCollisions,
} from './rustEngineBridge';

test('todos os NPCs da cidade têm moradia em um imóvel existente e nenhum imóvel fica vazio', () => {
  assert.equal(CITY_BUILDING_ROSTER.length, CITY_HOUSE_SPECS.length);

  for (const building of CITY_BUILDING_ROSTER) {
    assert.ok(
      building.residents.length >= 1,
      `Imóvel ${building.id} deve ter ao menos 1 morador`,
    );
  }

  for (const spec of CITY_NPC_SPECS) {
    const buildingId = getNpcHomeBuildingId(spec.id);
    const building = getBuildingById(buildingId);
    assert.ok(building, `Moradia inválida para ${spec.id}`);
    assert.ok(
      building.residents.includes(spec.id),
      `NPC ${spec.id} precisa constar na lista de moradores de ${building.id}`,
    );
  }
});

test('portas e pontos de saída dos imóveis são alcançáveis e desobstruídos', () => {
  for (const building of CITY_BUILDING_ROSTER) {
    const nearest = findNearestBuildingDoor(building.doorX, building.doorZ, 0.5);
    assert.equal(nearest?.id, building.id);

    const [rx, rz] = resolveCityCollisions(building.exitX, building.exitZ);
    const shift = Math.hypot(rx - building.exitX, rz - building.exitZ);
    assert.ok(
      shift <= 0.05,
      `Ponto de saída (${building.exitX}, ${building.exitZ}) de ${building.id} colide na cidade (deslocamento ${shift.toFixed(3)})`,
    );
  }
});

test('ciclo de dia e noite cobre todas as fases e aplica tempestade', () => {
  const expectedPhases = new Map<number, string>([
    [0.08, 'Madrugada'],
    [0.26, 'Amanhecer'],
    [0.5, 'Dia'],
    [0.75, 'Entardecer'],
    [0.92, 'Noite'],
  ]);

  for (const [t, expected] of expectedPhases) {
    const state = evaluateDayNightCycle(t, false);
    assert.equal(state.phaseLabel, expected);
  }

  assert.equal(evaluateDayNightCycle(presetToTimeOfDay('day')).isNight, false);
  assert.equal(evaluateDayNightCycle(presetToTimeOfDay('night')).isNight, true);

  const storm = evaluateDayNightCycle(0.5, true);
  assert.ok(storm.rainIntensity > 0.5);
  assert.ok(storm.fogDensity > evaluateDayNightCycle(0.5, false).fogDensity);
});

test('interiores dos imóveis possuem colisão, passagem livre e moradores posicionados sem sobreposição', () => {
  const dummyTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  for (const building of CITY_BUILDING_ROSTER) {
    const present = new Set(building.residents);
    const interior = buildInteriorScene(building, dummyTex, present);
    assert.equal(interior.meta.id, building.id);
    assert.ok(interior.colliders.length >= 3, `${building.id} deve ter mobília temática`);

    const [sx, sz] = resolveInteriorCollisions(interior, interior.spawnX, interior.spawnZ);
    const spawnShift = Math.hypot(sx - interior.spawnX, sz - interior.spawnZ);
    assert.ok(
      spawnShift <= 0.05,
      `Spawn de ${building.id} está obstruído por mobília (deslocamento ${spawnShift.toFixed(3)})`,
    );

    const [ex, ez] = resolveInteriorCollisions(interior, interior.exitDoorX, interior.exitDoorZ - 0.5);
    const exitShift = Math.hypot(ex - interior.exitDoorX, ez - (interior.exitDoorZ - 0.5));
    assert.ok(
      exitShift <= 0.05,
      `Porta de saída de ${building.id} está obstruída (deslocamento ${exitShift.toFixed(3)})`,
    );

    for (const npc of interior.npcs) {
      for (const box of interior.colliders) {
        const insideBox =
          Math.abs(npc.x - box.x) < box.hx - 0.05 &&
          Math.abs(npc.z - box.z) < box.hz - 0.05;
        assert.equal(
          insideBox,
          false,
          `Morador ${npc.spec.id} em ${building.id} sobrepõe mobília em (${box.x}, ${box.z})`,
        );
      }
    }

    const [cx, cz] = resolveInteriorCollisions(interior, 999, -999);
    assert.ok(Math.abs(cx) <= interior.halfW);
    assert.ok(Math.abs(cz) <= interior.halfD);

    disposeInteriorScene(interior);
  }
  dummyTex.dispose();
});

test('dono ou morador próximo da porta ou do jogador entra junto na residência ou comércio', () => {
  const bakery = getBuildingById('b0_padaria')!;
  const bakerSpec = CITY_NPC_SPECS.find((s) => s.id === 'city_baker')!;
  assert.ok(bakerSpec);

  // De dia, o padeiro fica na barraca próxima à porta da padaria -> entra junto
  const bakeryEntry = selectResidentsEnteringBuilding(
    bakery,
    bakery.doorX,
    bakery.doorZ - 0.8,
    [{ id: bakerSpec.id, x: bakerSpec.x, z: bakerSpec.z, atHomeInside: false }],
  );
  assert.equal(bakeryEntry.presentIds.has('city_baker'), true);
  assert.equal(bakeryEntry.accompaniedIds.has('city_baker'), true);

  // Residência: se o morador está longe (trabalhando na praça), não entra junto
  const westHouse = getBuildingById('b12_casa_oeste_1')!;
  const fruitVendorSpec = CITY_NPC_SPECS.find((s) => s.id === 'city_stall_fruit_vendor')!;
  assert.ok(fruitVendorSpec);
  const farEntry = selectResidentsEnteringBuilding(
    westHouse,
    westHouse.doorX,
    westHouse.doorZ,
    [{ id: fruitVendorSpec.id, x: fruitVendorSpec.x, z: fruitVendorSpec.z, atHomeInside: false }],
  );
  assert.equal(farEntry.presentIds.has('city_stall_fruit_vendor'), false);
  assert.equal(farEntry.accompaniedIds.has('city_stall_fruit_vendor'), false);

  // Residência: se o morador estiver perto da porta ou perto do jogador, entra junto
  const nearEntry = selectResidentsEnteringBuilding(
    westHouse,
    westHouse.doorX,
    westHouse.doorZ,
    [
      {
        id: 'city_stall_fruit_vendor',
        x: westHouse.doorX + OWNER_NEARBY_DOOR_RADIUS - 1.0,
        z: westHouse.doorZ,
        atHomeInside: false,
      },
    ],
  );
  assert.equal(nearEntry.presentIds.has('city_stall_fruit_vendor'), true);
  assert.equal(nearEntry.accompaniedIds.has('city_stall_fruit_vendor'), true);

  // À noite, morador já recolhido (atHomeInside) segue presente sem ser duplicado em accompaniedIds
  const nightEntry = selectResidentsEnteringBuilding(
    westHouse,
    westHouse.doorX,
    westHouse.doorZ,
    [{ id: 'city_stall_fruit_vendor', x: 0, z: 0, atHomeInside: true }],
  );
  assert.equal(nightEntry.presentIds.has('city_stall_fruit_vendor'), true);
  assert.equal(nightEntry.accompaniedIds.has('city_stall_fruit_vendor'), false);
});

test('animação de entrada no interior abre a porta, faz o NPC caminhar até o posto e fecha a porta', () => {
  const dummyTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  for (const building of CITY_BUILDING_ROSTER) {
    const present = new Set(building.residents);
    const interior = buildInteriorScene(building, dummyTex, present, present);

    if (interior.npcs.length === 0) {
      disposeInteriorScene(interior);
      continue;
    }

    // No instante inicial, quem entrou com o jogador começa na soleira, não no posto final
    for (const entry of interior.enteringNpcs) {
      assert.equal(entry.active, true);
      assert.equal(entry.actor.interiorEntering, true);
      assert.ok(entry.actor.z > interior.halfD - 0.1);
    }

    // Avança 0.4s: porta abre e o primeiro NPC fica visível caminhando para dentro
    let elapsed = 0;
    for (let s = 0; s < 12; s++) {
      elapsed += 1 / 30;
      updateInteriorScene(interior, 1 / 30, elapsed, interior.spawnX, interior.spawnZ);
    }
    assert.ok(interior.doorOpenAngle > 0.3, `Porta de ${building.id} deve abrir na entrada`);
    assert.equal(interior.enteringNpcs[0].actor.rig.group.visible, true);

    // Simula até 7s: todos devem concluir o trajeto até o posto interno e a porta fecha
    for (let s = 0; s < 210; s++) {
      elapsed += 1 / 30;
      updateInteriorScene(interior, 1 / 30, elapsed, interior.spawnX, interior.spawnZ);
    }
    for (const entry of interior.enteringNpcs) {
      assert.equal(entry.active, false, `NPC ${entry.actor.spec.id} em ${building.id} não terminou entrada`);
      assert.equal(entry.actor.interiorEntering, false);
      const distTarget = Math.hypot(
        entry.actor.x - entry.targetX,
        entry.actor.z - entry.targetZ,
      );
      assert.ok(distTarget <= 0.1, `NPC ${entry.actor.spec.id} em ${building.id} ficou a ${distTarget.toFixed(2)}m do posto`);
    }
    assert.ok(interior.doorOpenAngle < 0.1, `Porta de ${building.id} deve fechar após entrada`);

    disposeInteriorScene(interior);
  }
  dummyTex.dispose();
});

test('entrada do esgoto na cidade e mapa do Esgoto da Cidade possuem passagem, pontes e colisão íntegros', () => {
  assert.equal(isNearCitySewerEntrance(CITY_SEWER_ENTRANCE.x, CITY_SEWER_ENTRANCE.z), true);
  assert.equal(isNearCitySewerEntrance(0, -225), false);

  const [retX, retZ] = resolveCityCollisions(
    CITY_SEWER_ENTRANCE.exitX,
    CITY_SEWER_ENTRANCE.exitZ,
  );
  const returnShift = Math.hypot(
    retX - CITY_SEWER_ENTRANCE.exitX,
    retZ - CITY_SEWER_ENTRANCE.exitZ,
  );
  assert.ok(returnShift <= 0.05, 'Saída do esgoto na cidade deve estar desobstruída');

  const prop = buildCitySewerEntranceProp();
  assert.ok(prop.children.length >= 6);

  const dummyTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  const sewer = buildSewerScene(dummyTex);
  assert.equal(sewer.name, 'Esgoto da Cidade');
  assert.ok(sewer.colliders.length >= 8);

  // Spawn e ponto da escada de saída devem estar livres
  const [sx, sz] = resolveSewerCollisions(sewer, sewer.spawnX, sewer.spawnZ);
  assert.ok(Math.hypot(sx - sewer.spawnX, sz - sewer.spawnZ) <= 0.05);
  const [ex, ez] = resolveSewerCollisions(sewer, sewer.exitLadderX, sewer.exitLadderZ - 0.8);
  assert.ok(Math.hypot(ex - sewer.exitLadderX, ez - (sewer.exitLadderZ - 0.8)) <= 0.05);

  // Pontes central (z=0) e norte (z=-11.3) permitem atravessar o canal central de oeste a leste
  for (const bz of [0, -11.3]) {
    for (const bx of [-4, -2, 0, 2, 4]) {
      const [rx, rz] = resolveSewerCollisions(sewer, bx, bz);
      assert.ok(
        Math.hypot(rx - bx, rz - bz) <= 0.05,
        `Ponte do esgoto em (${bx}, ${bz}) não deve estar bloqueada`,
      );
    }
  }

  // Canal sem ponte bloqueia queda na água
  const [cx, cz] = resolveSewerCollisions(sewer, 0, 6.0);
  assert.ok(Math.abs(cx) >= 2.5 || Math.abs(cz - 6.0) > 1.0);

  updateSewerScene(sewer, 1 / 30, 1.5);
  disposeSewerScene(sewer);
  dummyTex.dispose();
});

test('partes 5, 6 e 7 são florestas a esquerda, acima e a direita da cidade com passagem livre pelos portões', () => {
  // Posicionamento relativo à cidade ([-50.5..50.5] x [-285.5..-193.5])
  assert.ok(FOREST_ZONE_BOUNDS[5].maxX < -50.5, 'Parte 5 deve ficar à esquerda da cidade');
  assert.ok(FOREST_ZONE_BOUNDS[6].maxZ < -285.5, 'Parte 6 deve ficar acima/norte da cidade');
  assert.ok(FOREST_ZONE_BOUNDS[7].minX > 50.5, 'Parte 7 deve ficar à direita da cidade');

  // Identificação 2D de zona
  assert.equal(getZoneFromCoords(0, -225), 4);
  assert.equal(getZoneFromCoords(-70, -231.75), 5);
  assert.equal(getZoneFromCoords(9.3, -315), 6);
  assert.equal(getZoneFromCoords(70, -231.75), 7);

  // Caminhar da cidade para a Parte 5 (Portão Oeste)
  const world = RustMirroredGameWorld.createDevTest('biel');
  world.biel.x = -36.0;
  world.biel.z = CITY_GATE_WEST.z;
  for (let i = 0; i < 160; i++) {
    world.tick(1 / 30, -1, 0);
  }
  assert.ok(world.biel.x <= FOREST_ZONE_BOUNDS[5].maxX, `Deveria atravessar Portão Oeste até Parte 5, parou em x=${world.biel.x}`);
  assert.equal(world.getHudSnapshot().zone, 5);

  // Voltar da Parte 5 para a cidade pelo Portão Oeste
  for (let i = 0; i < 160; i++) {
    world.tick(1 / 30, 1, 0);
  }
  assert.ok(world.biel.x >= -48.5, `Deveria retornar à cidade pelo Portão Oeste, parou em x=${world.biel.x}`);
  assert.equal(world.getHudSnapshot().zone, 4);

  // Caminhar da cidade para a Parte 7 (Portão Leste)
  world.biel.x = 36.0;
  world.biel.z = CITY_GATE_EAST.z;
  for (let i = 0; i < 160; i++) {
    world.tick(1 / 30, 1, 0);
  }
  assert.ok(world.biel.x >= FOREST_ZONE_BOUNDS[7].minX, `Deveria atravessar Portão Leste até Parte 7, parou em x=${world.biel.x}`);
  assert.equal(world.getHudSnapshot().zone, 7);

  // Caminhar da cidade para a Parte 6 (Portão Norte)
  world.biel.x = CITY_GATE_NORTH.x;
  world.biel.z = -266.0;
  for (let i = 0; i < 160; i++) {
    world.tick(1 / 30, 0, -1);
  }
  assert.ok(world.biel.z <= FOREST_ZONE_BOUNDS[6].maxZ, `Deveria atravessar Portão Norte até Parte 6, parou em z=${world.biel.z}`);
  assert.equal(world.getHudSnapshot().zone, 6);

  // Pontos de teleporte nas florestas devem estar livres de obstáculos
  for (const zId of [5, 6, 7] as const) {
    const { toX, toZ } = world.teleportToZone(zId);
    assert.equal(getZoneFromCoords(toX, toZ), zId);
    const [rx, rz] = resolveSingleForestCollisions(zId, toX, toZ);
    assert.ok(Math.hypot(rx - toX, rz - toZ) <= 0.05);
    assert.ok(FOREST_PROP_DATA.trees.some((t) => t.zone === zId && !t.isBorder));
  }

  // Colisão com tronco de árvore dentro da floresta empurra o jogador para fora do tronco
  const sampleTree = FOREST_PROP_DATA.trees.find((t) => t.zone === 5 && !t.isBorder)!;
  const [tx, tz] = resolveSingleForestCollisions(5, sampleTree.x, sampleTree.z);
  assert.ok(Math.hypot(tx - sampleTree.x, tz - sampleTree.z) >= 0.6);
});


