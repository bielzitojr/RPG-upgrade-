import test from 'node:test';
import assert from 'node:assert/strict';
import { PvaEngine } from './pvaSystem';
import { PVA_ENVIRONMENT_PRESETS } from './pvaEnvironment';
import { DEFAULT_VISION_CONFIG } from './pvaConfig';
import { PvaObstacle, PvaWorldObject } from './pvaTypes';
import { buildStaticWorldPvaData, resolveCityNpcPvaProfile } from './pvaWorldBuilder';
import { CITY_NPC_SPECS } from '../cityNpcs';
import { NPC_DEFINITIONS, NPC_ORDER } from '../quests';

function makeHumanGuard(id = 'guard_1', x = 0, z = 0, bodyYaw = 0) {
  return {
    id,
    name: `Guarda ${id}`,
    speciesId: 'human_guard' as const,
    x,
    y: 0,
    z,
    bodyYaw,
  };
}

function makeTarget(overrides: Partial<PvaWorldObject> = {}): PvaWorldObject {
  return {
    id: 'target_1',
    displayName: 'Biel, o Mago',
    category: 'player',
    lookalikeGroup: 'traveler',
    x: 0,
    y: 0,
    z: 6,
    vx: 0,
    vy: 0,
    vz: 0,
    width: 0.72,
    height: 1.85,
    depth: 0.72,
    luminosity: 0.08,
    contrast: 0.96,
    camouflage: 0,
    equipmentSummary: 'Cajado Arcano e Manto Azul',
    isFriendly: true,
    ...overrides,
  };
}

function stepSeconds(engine: PvaEngine, totalSeconds: number, dt = 0.1): void {
  const steps = Math.ceil(totalSeconds / dt);
  for (let i = 0; i < steps; i++) {
    engine.step(dt, { forceAllAgents: true });
  }
}

test('1. Curta distância (0-10m) à frente confirma identidade e equipamento progressivamente (Nível 4)', () => {
  const engine = new PvaEngine();
  engine.registerAgent({
    id: 'npc_short',
    name: 'Aldeão',
    speciesId: 'human',
    x: 0,
    y: 0,
    z: 0,
    bodyYaw: 0, // olhando para +Z
  });
  engine.upsertObject(makeTarget({ x: 0, z: 6 }));

  // Primeiro passo: ainda em reconhecimento progressivo (não instantâneo 100% em 1 frame pequeno)
  engine.step(0.05, { forceAllAgents: true });
  const early = engine.getAgentPerceived('npc_short', 'target_1');
  assert.ok(early && early.visible);
  assert.equal(early.rangeTier, 'short');
  assert.ok(early.confidence > 0 && early.confidence < 0.84, 'Reconhecimento deve evoluir progressivamente');

  // Após ~1.5s observando à curta distância: Nível 4 confirmado
  stepSeconds(engine, 1.8, 0.12);
  const confirmed = engine.getAgentPerceived('npc_short', 'target_1');
  assert.ok(confirmed);
  assert.equal(confirmed.detectionLevel, 4);
  assert.equal(confirmed.confirmedIdentity, 'Biel, o Mago');
  assert.equal(confirmed.equipmentPerceived, 'Cajado Arcano e Manto Azul');
});

test('2. Média distância (10-50m) reconhece categoria geral sem confirmar identidade exata imediata', () => {
  const engine = new PvaEngine();
  engine.registerAgent({
    id: 'npc_med',
    name: 'Observador',
    speciesId: 'human',
    x: 0,
    y: 0,
    z: 0,
    bodyYaw: 0,
  });
  // 34 metros à frente em boas condições de luz
  engine.upsertObject(
    makeTarget({
      x: 0,
      z: 34,
      contrast: 0.9,
      luminosity: 0.05,
    }),
  );

  stepSeconds(engine, 2.5, 0.12);
  const perc = engine.getAgentPerceived('npc_med', 'target_1');
  assert.ok(perc && perc.visible);
  assert.equal(perc.rangeTier, 'medium');
  assert.ok(perc.detectionLevel >= 2 && perc.detectionLevel <= 3);
  assert.equal(perc.perceivedCategory, 'player');
  assert.equal(perc.confirmedIdentity, null);
});

test('3. Longa distância (50-150m) percebe silhueta/movimento incerto, e objeto gigante/luminoso >150m ainda é notado', () => {
  const engine = new PvaEngine();
  engine.registerAgent(makeHumanGuard('vigia', 0, 0, 0));

  // Humano comum a 110m (longa distância): silhueta/movimento sem identidade confirmada
  engine.upsertObject(
    makeTarget({
      id: 'far_walker',
      x: 0,
      z: 110,
      vx: 2.8,
      vz: 0,
      luminosity: 0.05,
    }),
  );
  // Humano comum e discreto a 175m (>150m): não deve ser detectado como corte automático mágico
  engine.upsertObject(
    makeTarget({
      id: 'beyond_normal',
      x: 12,
      z: 175,
      width: 0.7,
      height: 1.8,
      luminosity: 0.02,
      contrast: 0.65,
    }),
  );
  // Grande farol/monólito luminoso a 180m (>150m): deve continuar perceptível
  engine.upsertObject(
    makeTarget({
      id: 'far_beacon',
      displayName: 'Colosso Solar',
      category: 'structure',
      x: -14,
      z: 180,
      width: 6.0,
      height: 10.0,
      depth: 6.0,
      luminosity: 1.25,
      contrast: 1.35,
    }),
  );

  stepSeconds(engine, 2.5, 0.12);
  const farPerc = engine.getAgentPerceived('vigia', 'far_walker');
  assert.ok(farPerc && farPerc.visible);
  assert.equal(farPerc.rangeTier, 'long');
  assert.ok(farPerc.detectionLevel >= 1 && farPerc.detectionLevel <= 2);
  assert.equal(farPerc.confirmedIdentity, null);

  const beyondNormal = engine.getAgentPerceived('vigia', 'beyond_normal');
  assert.equal(beyondNormal, null);

  const beacon = engine.getAgentPerceived('vigia', 'far_beacon');
  assert.ok(beacon && beacon.visible);
  assert.equal(beacon.rangeTier, 'beyond');
  assert.ok(beacon.detectionLevel >= 1);
});

test('4. Obstáculo sólido opaco (muro) bloqueia completamente a detecção visual', () => {
  const engine = new PvaEngine();
  engine.registerAgent(makeHumanGuard('g_wall', 0, 0, 0));
  const wall: PvaObstacle = {
    id: 'solid_wall',
    kind: 'aabb',
    x: 0,
    z: 4,
    hx: 5,
    hz: 0.5,
    minY: 0,
    maxY: 4,
    opaque: true,
    transmission: 0,
  };
  engine.setObstacles([wall]);
  engine.upsertObject(makeTarget({ x: 0, z: 8 }));

  stepSeconds(engine, 2.0, 0.12);
  const perc = engine.getAgentPerceived('g_wall', 'target_1');
  assert.equal(perc, null);
  assert.equal(engine.getAgentMemory('g_wall', 'target_1'), null);
});

test('5. Alvo parcialmente oculto atrás de cobertura baixa ainda é detectado com exposição parcial', () => {
  const engine = new PvaEngine();
  engine.registerAgent(makeHumanGuard('g_cover', 0, 0, 0));
  // Mureta de 1.15m bloqueia pernas e parte do tronco, mas deixa cabeça/ombros expostos (alvo 1.85m)
  engine.setObstacles([
    {
      id: 'low_wall',
      kind: 'aabb',
      x: 0,
      z: 4,
      hx: 4,
      hz: 0.4,
      minY: 0,
      maxY: 1.15,
      opaque: true,
      transmission: 0,
    },
  ]);
  engine.upsertObject(makeTarget({ x: 0, z: 7 }));

  stepSeconds(engine, 2.0, 0.12);
  const perc = engine.getAgentPerceived('g_cover', 'target_1');
  assert.ok(perc && perc.visible);
  assert.ok(perc.exposure > 0.15 && perc.exposure < 0.95);
  assert.ok(perc.detectionLevel >= 2);
});

test('6. Movimento na visão periférica dispara atenção e rotação do olhar para o estímulo', () => {
  const engine = new PvaEngine();
  engine.registerAgent({
    id: 'npc_periph',
    name: 'Sentinela',
    speciesId: 'human',
    x: 0,
    y: 0,
    z: 0,
    bodyYaw: 0, // cone central +-60°, periférico até +-90°
  });
  // Alvo a ~76° à direita (zona periférica), correndo rápido
  engine.upsertObject(
    makeTarget({
      id: 'runner',
      x: 7.76,
      z: 1.94, // atan2(7.76, 1.94) ≈ 76°
      vx: 0,
      vz: 4.5,
    }),
  );

  stepSeconds(engine, 0.6, 0.1);
  const periphSnap = engine.getAgentSnapshot('npc_periph');
  assert.ok(periphSnap);
  const perc = periphSnap.perceived.find((p) => p.entityId === 'runner');
  assert.ok(perc && perc.visible);
  assert.equal(perc.zone, 'peripheral');
  assert.equal(periphSnap.attention.targetId, 'runner');
  // Alvo periférico não pode confirmar identidade imediatamente antes de virar a cabeça
  assert.ok(perc.detectionLevel <= 2);

  // Agora o NPC vira a cabeça em direção ao alvo de atenção
  engine.updateAgentTransform({
    id: 'npc_periph',
    headYaw: periphSnap.attention.gazeTargetYaw,
  });
  stepSeconds(engine, 1.8, 0.12);
  const focused = engine.getAgentPerceived('npc_periph', 'runner');
  assert.ok(focused && focused.zone === 'central');
  assert.ok(focused.detectionLevel >= 3);
});

test('7. Alvo atrás da cabeça (ponto cego) não é detectado por humano', () => {
  const engine = new PvaEngine();
  engine.registerAgent({
    id: 'npc_back',
    name: 'Aldeão',
    speciesId: 'human',
    x: 0,
    y: 0,
    z: 0,
    bodyYaw: 0,
  });
  // Diretamente atrás (-Z) a apenas 2.5m
  engine.upsertObject(makeTarget({ id: 'sneaker', x: 0, z: -2.5, vx: 1.2, vz: 0 }));

  stepSeconds(engine, 2.0, 0.1);
  assert.equal(engine.getAgentPerceived('npc_back', 'sneaker'), null);
});

test('8. Saída do campo visual / ocultação gera perda gradual de confiança (sem esquecimento instantâneo)', () => {
  const engine = new PvaEngine();
  engine.registerAgent(makeHumanGuard('g_decay', 0, 0, 0));
  engine.upsertObject(makeTarget({ id: 'hero', x: 0, z: 5 }));

  stepSeconds(engine, 2.0, 0.12);
  const seen = engine.getAgentPerceived('g_decay', 'hero');
  assert.ok(seen && seen.confidence > 0.85);

  // Move o alvo atrás de um muro sólido
  engine.setObstacles([
    {
      id: 'hide_wall',
      kind: 'aabb',
      x: 0,
      z: 3,
      hx: 6,
      hz: 0.4,
      minY: 0,
      maxY: 4,
      opaque: true,
      transmission: 0,
    },
  ]);

  engine.step(0.5, { forceAllAgents: true });
  const memShort = engine.getAgentMemory('g_decay', 'hero');
  assert.ok(memShort);
  assert.equal(memShort.stillVisible, false);
  // Confiança ainda alta logo após desaparecer
  assert.ok(memShort.confidence > 0.7);

  stepSeconds(engine, 8.0, 0.2);
  const memLater = engine.getAgentMemory('g_decay', 'hero');
  assert.ok(memLater);
  assert.ok(memLater.confidence < memShort.confidence);
  assert.ok(memLater.timeSinceLastSeen >= 8.0);
});

test('9. Memória visual preserva última posição conhecida e gera busca ativa após ameaça sumir', () => {
  const engine = new PvaEngine();
  engine.registerAgent(makeHumanGuard('g_search', 0, 0, 0));
  engine.upsertObject(
    makeTarget({
      id: 'wolf_threat',
      displayName: 'Predador Feroz',
      category: 'predator',
      isThreat: true,
      isFriendly: false,
      x: 2,
      z: 7,
    }),
  );

  stepSeconds(engine, 1.8, 0.12);
  const saw = engine.getAgentBehavior('g_search');
  assert.ok(saw && saw.intent === 'combat_alert');

  // Ameaça desaparece atrás de um pilar largo em (2, 4)
  engine.setObstacles([
    {
      id: 'pillar',
      kind: 'aabb',
      x: 2,
      z: 4,
      hx: 3,
      hz: 0.5,
      minY: 0,
      maxY: 4,
      opaque: true,
      transmission: 0,
    },
  ]);

  engine.step(0.4, { forceAllAgents: true });
  const mem = engine.getAgentMemory('g_search', 'wolf_threat');
  const behavior = engine.getAgentBehavior('g_search');
  assert.ok(mem);
  assert.equal(mem.stillVisible, false);
  assert.ok(Math.abs(mem.lastKnownPosition.x - 2) < 0.01);
  assert.ok(Math.abs(mem.lastKnownPosition.z - 7) < 0.01);
  assert.ok(behavior && behavior.intent === 'search_last_known');
  assert.ok(behavior.moveToPos);
  assert.ok(Math.abs(behavior.moveToPos.z - 7) < 0.01);
});

test('10. Baixa luminosidade noturna degrada fortemente a percepção de humanos', () => {
  const dayEngine = new PvaEngine();
  dayEngine.setEnvironment(PVA_ENVIRONMENT_PRESETS.day);
  dayEngine.registerAgent({
    id: 'h_day',
    name: 'Humano Dia',
    speciesId: 'human',
    x: 0,
    y: 0,
    z: 0,
    bodyYaw: 0,
  });
  dayEngine.upsertObject(makeTarget({ id: 't_dark', x: 0, z: 18, luminosity: 0 }));
  stepSeconds(dayEngine, 2.2, 0.12);

  const nightEngine = new PvaEngine();
  nightEngine.setEnvironment({
    dayPhase: 'night',
    ambientLight: 0.05,
    fogDensity: 0.12,
    rainIntensity: 0,
  });
  nightEngine.registerAgent({
    id: 'h_night',
    name: 'Humano Noite',
    speciesId: 'human',
    x: 0,
    y: 0,
    z: 0,
    bodyYaw: 0,
  });
  nightEngine.upsertObject(makeTarget({ id: 't_dark', x: 0, z: 18, luminosity: 0 }));
  stepSeconds(nightEngine, 2.2, 0.12);

  const dayPerc = dayEngine.getAgentPerceived('h_day', 't_dark');
  const nightPerc = nightEngine.getAgentPerceived('h_night', 't_dark');
  const dayConf = dayPerc?.confidence ?? 0;
  const nightConf = nightPerc?.confidence ?? 0;

  assert.ok(dayConf > 0.55);
  assert.ok(nightConf < dayConf * 0.45);
});

test('11. Fonte de luz local ilumina apenas alvos realmente atingidos (bloqueio por obstáculo respeitado)', () => {
  const engine = new PvaEngine();
  engine.setEnvironment({
    dayPhase: 'night',
    ambientLight: 0.05,
    fogDensity: 0.08,
    rainIntensity: 0,
  });
  engine.registerAgent({
    id: 'obs_lamp',
    name: 'Vigia Noturno',
    speciesId: 'human',
    x: 0,
    y: 0,
    z: 0,
    bodyYaw: 0,
  });

  // Alvo A está próximo de um poste ativo; Alvo B está no escuro e há um muro entre o poste e B
  engine.setLights([
    {
      id: 'street_lamp',
      x: -5,
      y: 3,
      z: 14,
      intensity: 1.1,
      radius: 12,
      castOcclusion: true,
      active: true,
    },
  ]);
  engine.setObstacles([
    {
      id: 'light_blocker',
      kind: 'aabb',
      x: 2,
      z: 14,
      hx: 0.5,
      hz: 5,
      minY: 0,
      maxY: 4.5,
      opaque: true,
      transmission: 0,
    },
  ]);

  engine.upsertObject(
    makeTarget({ id: 'lit_target', x: -5, z: 14, luminosity: 0 }),
  );
  engine.upsertObject(
    makeTarget({ id: 'shadow_target', x: 5, z: 14, luminosity: 0 }),
  );

  stepSeconds(engine, 2.2, 0.12);
  const lit = engine.getAgentPerceived('obs_lamp', 'lit_target');
  const shadowed = engine.getAgentPerceived('obs_lamp', 'shadow_target');

  assert.ok(lit && lit.effectiveLight > 0.75);
  assert.ok(lit.confidence > 0.5);
  assert.ok((shadowed?.effectiveLight ?? 0) < 0.1);
  assert.ok((shadowed?.confidence ?? 0) < lit.confidence * 0.35);
});

test('12. Perfis visuais distintos por espécie (coelho panorâmico foge, coruja enxerga à noite, lobo rastreia)', () => {
  const engine = new PvaEngine();
  engine.setEnvironment({
    dayPhase: 'night',
    ambientLight: 0.06,
    fogDensity: 0.05,
    rainIntensity: 0,
  });

  // Coelho olhando para +Z, lobo a 140° lateral-traseiro (dentro dos 325° panorâmicos do coelho, mas fora de 180° humano)
  engine.registerAgent({
    id: 'rabbit',
    name: 'Coelho',
    speciesId: 'herbivore_rabbit',
    x: 0,
    y: 0,
    z: 0,
    bodyYaw: 0,
  });
  engine.registerAgent({
    id: 'human_ref',
    name: 'Humano',
    speciesId: 'human',
    x: 0,
    y: 0,
    z: 0,
    bodyYaw: 0,
  });
  engine.registerAgent({
    id: 'owl',
    name: 'Coruja',
    speciesId: 'nocturnal_owl',
    x: 0,
    y: 2,
    z: 0,
    bodyYaw: 0,
  });

  // Ameaça lateral-traseira a ~135° (6m) para testar visão panorâmica do coelho vs cego humano
  engine.upsertObject(
    makeTarget({
      id: 'rear_wolf',
      displayName: 'Lobo Cinzento',
      category: 'predator',
      isThreat: true,
      isFriendly: false,
      x: 4.2,
      z: -4.2,
      vx: 1.5,
      vz: 1.0,
      luminosity: 0,
    }),
  );
  // Alvo frontal a 18m no escuro para testar coruja noturna vs humano no escuro
  engine.upsertObject(
    makeTarget({
      id: 'night_prey',
      displayName: 'Viajante',
      category: 'player',
      x: 0,
      z: 18,
      luminosity: 0,
    }),
  );

  stepSeconds(engine, 2.0, 0.12);

  const rabbitPerc = engine.getAgentPerceived('rabbit', 'rear_wolf');
  const rabbitBeh = engine.getAgentBehavior('rabbit');
  const humanRear = engine.getAgentPerceived('human_ref', 'rear_wolf');

  assert.ok(rabbitPerc && rabbitPerc.visible, 'Coelho deve detectar predador em ângulo lateral-traseiro');
  assert.equal(humanRear, null, 'Humano não deve ver em 135° atrás sem virar');
  assert.equal(rabbitBeh?.intent, 'flee');

  const owlFront = engine.getAgentPerceived('owl', 'night_prey');
  const humanFront = engine.getAgentPerceived('human_ref', 'night_prey');
  assert.ok(owlFront && owlFront.confidence > 0.6);
  assert.ok(owlFront.confidence > (humanFront?.confidence ?? 0) * 1.8);
});

test('13. Desempenho escalável com múltiplos NPCs (75 NPCs, 40 objetos, 40 obstáculos)', () => {
  const engine = new PvaEngine();
  const obstacles: PvaObstacle[] = [];
  for (let i = 0; i < 40; i++) {
    obstacles.push({
      id: `obs_${i}`,
      kind: 'aabb',
      x: ((i % 8) - 4) * 18,
      z: (Math.floor(i / 8) - 2) * 20,
      hx: 2.2,
      hz: 2.2,
      minY: 0,
      maxY: 4,
      opaque: true,
      transmission: 0,
    });
  }
  engine.setObstacles(obstacles);

  for (let i = 0; i < 75; i++) {
    engine.registerAgent({
      id: `perf_npc_${i}`,
      name: `NPC ${i}`,
      speciesId: i % 5 === 0 ? 'human_guard' : 'human',
      x: ((i % 10) - 5) * 12,
      y: 0,
      z: (Math.floor(i / 10) - 3) * 14,
      bodyYaw: (i * 0.7) % (Math.PI * 2),
    });
  }

  const objs: PvaWorldObject[] = [];
  for (let i = 0; i < 40; i++) {
    objs.push(
      makeTarget({
        id: `perf_obj_${i}`,
        x: ((i % 8) - 4) * 14 + 3,
        z: (Math.floor(i / 8) - 2) * 16 + 3,
      }),
    );
  }
  engine.syncObjects(objs);

  const t0 = performance.now();
  for (let frame = 0; frame < 60; frame++) {
    engine.step(1 / 60, { focalX: 0, focalZ: 0 });
  }
  const elapsedMs = performance.now() - t0;
  assert.ok(
    elapsedMs < 450,
    `60 frames com 75 NPCs devem rodar bem abaixo de 450ms (real: ${elapsedMs.toFixed(1)}ms)`,
  );
});

test('14. Isolamento estrito de conhecimento entre NPCs (sem telepatia global)', () => {
  const engine = new PvaEngine();
  engine.registerAgent(makeHumanGuard('guard_see', 0, 0, 0)); // olhando para +Z
  engine.registerAgent(makeHumanGuard('guard_blind', 60, 0, Math.PI)); // longe e de costas (-Z)

  engine.upsertObject(
    makeTarget({
      id: 'intruder',
      displayName: 'Invasor',
      category: 'predator',
      isThreat: true,
      isFriendly: false,
      x: 0,
      z: 6,
    }),
  );

  stepSeconds(engine, 2.0, 0.12);
  assert.ok(engine.getAgentMemory('guard_see', 'intruder')?.confirmedIdentity === 'Invasor');
  assert.equal(engine.getAgentMemory('guard_blind', 'intruder'), null);

  // Alerta vocal localizado de alcance 15m NÃO alcança guard_blind a 60m
  const alerted = engine.triggerVocalAlert('guard_see', 'intruder', 15);
  assert.equal(alerted, 0);
  assert.equal(engine.getAgentMemory('guard_blind', 'intruder'), null);

  // Um colega próximo dentro do raio auditivo (8m) recebe pista inicial sem confirmação instantânea
  engine.registerAgent(makeHumanGuard('guard_near', 8, 0, Math.PI));
  const nearAlerted = engine.triggerVocalAlert('guard_see', 'intruder', 15);
  assert.equal(nearAlerted, 1);
  const nearMem = engine.getAgentMemory('guard_near', 'intruder');
  assert.ok(nearMem);
  assert.equal(nearMem.confirmedIdentity, null);
  assert.ok(nearMem.confidence < 0.35);
});

test('15. Compatibilidade com NPCs de missão, cidade e construção estática do mundo', () => {
  const worldPva = buildStaticWorldPvaData(
    [
      [0, 10, 1],
      [-10, -210, 4],
    ],
    { zone2Unlocked: false, zone3Unlocked: false, zone4Unlocked: true },
  );
  assert.ok(worldPva.obstacles.length > 25);
  assert.ok(worldPva.lights.length >= 12);
  assert.ok(DEFAULT_VISION_CONFIG.shortRange === 10);

  const engine = new PvaEngine();
  engine.setObstacles(worldPva.obstacles);
  engine.setLights(worldPva.lights);

  for (const id of NPC_ORDER) {
    const def = NPC_DEFINITIONS[id];
    engine.registerAgent({
      id,
      name: def.name,
      speciesId: id === 'npc_p1' ? 'human_guard' : 'human_mage',
      x: def.x,
      y: 0,
      z: def.z,
      bodyYaw: def.yaw,
    });
  }
  for (const spec of CITY_NPC_SPECS) {
    const profile = resolveCityNpcPvaProfile(spec);
    engine.registerAgent({
      id: spec.id,
      name: spec.id,
      speciesId: profile.speciesId,
      temperament: profile.temperament,
      distractionAmount: profile.distractionAmount,
      x: spec.x,
      y: 0,
      z: spec.z,
      bodyYaw: spec.yaw,
    });
  }

  assert.equal(engine.getAgentCount(), NPC_ORDER.length + CITY_NPC_SPECS.length);
  engine.upsertObject(makeTarget({ id: 'local_player', x: 0, z: -200 }));
  stepSeconds(engine, 1.0, 0.12);

  // Guardas do portão sul da cidade devem olhar/reagir ao jogador visível na entrada
  const look = engine.getAgentRelativeLookOffsets('city_gate_guard_w');
  assert.ok(look !== null);
  assert.ok(Math.abs(look.relYaw) > 0.01 || look.wantsStop === false);
});
