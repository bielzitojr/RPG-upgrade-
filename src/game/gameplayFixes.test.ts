import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BIEL_PASSIVE_META,
  BIEL_SKILL_ORDER,
  MARTINS_PASSIVE_META,
  TAIGA_PASSIVE_META,
  getEffectiveHeroSkillMeta,
  getHeroSkillMeta,
} from './bielSkills';
import { CHARACTERS, getCharacterForms } from './characters';
import {
  DEFAULT_TIGER_TAIL_PHYSICS_CONFIG,
  createTigerTailPhysicsState,
  resetTigerTailPhysicsState,
  solveTigerTailIdlePose,
  stepTigerTailPhysics,
} from './tigerTailPhysics';
import {
  DEFAULT_SLIME_SOFT_BODY_CONFIG,
  SLIME_NODE_COUNT,
  SLIME_NODE_SPECS,
  SLIME_SOFT_BODY_GLSL_COMMON,
  createDefaultSlimeSoftBodyConfig,
  createSlimeSoftBodyState,
  evaluateSlimeAttackCycle,
  evaluateSlimeMoveCycle,
  resetSlimeSoftBodyState,
  sanitizeSlimeSoftBodyConfig,
  stepSlimeSoftBodyPhysics,
} from './slimeSoftBody';
import { NPC_ORDER, areAllQuestsCompleted } from './quests';
import {
  RustMirroredGameWorld,
  CITY_BUFF_META,
  getBossHudTitle,
} from './rustEngineBridge';
import { createInitialUpgrades, getUpgradeCost } from './upgrades';
import { CharacterId, FrancisColossusState } from './types';
import {
  ALTAR_POS,
  SEWER_BOUNDS,
  WORLD_CHEST_SPECS,
  ZONE2_CRYSTAL_SPECS,
  ZONE3_PILLAR_SPECS,
  pointHitsStaticObstacle,
  resolveSewerStaticCollisions,
  resolveZone1ActorObstacles,
  resolveZone2ActorObstacles,
  resolveZone3ActorObstacles,
  resolveTaigaLeapTrajectory,
} from './worldObstacles';

test('projéteis são bloqueados por obstáculos estáticos em todas as zonas e no esgoto', () => {
  const ctx = {
    zone2Unlocked: true,
    zone3Unlocked: true,
    zone4Unlocked: true,
  };

  // Parte 1: Altar da Clareira bloqueia projéteis
  assert.equal(pointHitsStaticObstacle(ALTAR_POS.x, ALTAR_POS.z, 0.3, ctx), true);

  // Parte 2: Cristal das Ruínas bloqueia projéteis
  const [c2x, c2z] = ZONE2_CRYSTAL_SPECS[0];
  assert.equal(pointHitsStaticObstacle(c2x, c2z, 0.3, ctx), true);

  // Parte 3: Pilar da Cidadela bloqueia projéteis
  const [p3x, p3z] = ZONE3_PILLAR_SPECS[0];
  assert.equal(pointHitsStaticObstacle(p3x, p3z, 0.3, ctx), true);

  // Parte 4: Casa da Cidade bloqueia projéteis
  assert.equal(pointHitsStaticObstacle(-28.0, -202.5, 0.3, ctx), true);

  // Esgoto: paredes externas e obstáculos sólidos bloqueiam, mas canal central aberto permite passagem de projéteis
  assert.equal(
    pointHitsStaticObstacle(-9.2, -13.5, 0.3, { ...ctx, inSewer: true }),
    true,
  );
  assert.equal(
    pointHitsStaticObstacle(0.0, -5.8, 0.3, { ...ctx, inSewer: true }),
    false,
  );
  assert.equal(
    pointHitsStaticObstacle(SEWER_BOUNDS.halfW + 1, 0, 0.3, { ...ctx, inSewer: true }),
    true,
  );
});

test('colisões de atores nas Partes 1, 2, 3 e no Esgoto impedem atravessar pilares, rochas e paredes', () => {
  const [z1x, z1z] = resolveZone1ActorObstacles(ALTAR_POS.x + 0.1, ALTAR_POS.z + 0.1, 0.45);
  assert.ok(Math.hypot(z1x - ALTAR_POS.x, z1z - ALTAR_POS.z) >= 1.4);

  const [c2x, c2z] = ZONE2_CRYSTAL_SPECS[0];
  const [z2x, z2z] = resolveZone2ActorObstacles(c2x + 0.1, c2z + 0.1, 0.45);
  assert.ok(Math.hypot(z2x - c2x, z2z - c2z) > 1.0);

  const [p3x, p3z] = ZONE3_PILLAR_SPECS[0];
  const [z3x, z3z] = resolveZone3ActorObstacles(p3x + 0.05, p3z + 0.05, 0.45);
  assert.ok(Math.abs(z3x - p3x) > 0.5 || Math.abs(z3z - p3z) > 0.5);

  // No esgoto, jogador é mantido fora do canal central de água e dos limites internos
  const [sx, sz] = resolveSewerStaticCollisions(0, -5.8, 0.45);
  assert.ok(Math.abs(sx) >= 2.5);
  assert.ok(Math.abs(sx) <= SEWER_BOUNDS.halfW && Math.abs(sz) <= SEWER_BOUNDS.halfD);
});

test('todos os 12 personagens podem comprar, equipar e conjurar habilidades com nomes próprios', () => {
  const heroes: CharacterId[] = [
    'biel',
    'ariana',
    'ely',
    'martins',
    'francis',
    'anchie',
    'baldur',
    'harley',
    'sandra',
    'taiga',
    'teka',
    'theo',
  ];

  for (const hero of heroes) {
    const world = new RustMirroredGameWorld(hero, true);
    world.biel.gold = 2000;
    // Posição padrão (-10, 10) está perto do Altar da Clareira
    for (const skillId of BIEL_SKILL_ORDER) {
      const meta = getHeroSkillMeta(hero, skillId);
      assert.ok(meta.name.length > 0);
      assert.ok(meta.description.length > 0);

      const buy = world.buySkill(skillId);
      assert.equal(buy.ok, true, `${hero} deve poder comprar ${skillId}`);
    }

    for (const skillId of BIEL_SKILL_ORDER) {
      assert.equal(
        world.useBielSkill(skillId, 1, 0),
        true,
        `${hero} deve poder conjurar ${skillId}`,
      );
    }

    assert.equal(world.biel.unlockedSkills?.length, 4);
    assert.equal(world.biel.equippedSkills?.length, 4);
  }
});

test('Esgoto e Florestas 5, 6 e 7 possuem inimigos, mini-chefes e combate ativo sem corromper chefes Z1-Z3', () => {
  const world = new RustMirroredGameWorld('ariana', false);

  // Florestas 5, 6, 7 e Esgoto devem ter inimigos e mini-chefes no mundo inicial
  for (const z of [5, 6, 7] as const) {
    const zoneEnemies = world.enemies.filter((e) => !e.inSewer && e.zone === z);
    assert.ok(zoneEnemies.length >= 4, `Parte ${z} deve ter inimigos próprios`);
    const miniBoss = zoneEnemies.find((e) => e.isBoss);
    assert.ok(miniBoss && miniBoss.customName, `Parte ${z} deve ter mini-chefe nomeado`);
  }

  const sewerEnemies = world.enemies.filter((e) => e.inSewer);
  assert.ok(sewerEnemies.length >= 4, 'Esgoto deve ter inimigos');
  const sewerBoss = sewerEnemies.find((e) => e.isBoss);
  assert.ok(sewerBoss && sewerBoss.customName, 'Esgoto deve ter mini-chefe nomeado');

  // Entrar no esgoto e atacar/conjurar dentro do esgoto funciona normalmente
  world.biel.gold = 1000;
  world.buySkill('bolaDeFogo');
  world.enterSewer();
  assert.equal(world.biel.inSewer, true);
  assert.equal(world.performBasicAttack(0, -1), true);
  assert.equal(world.useBielSkill('bolaDeFogo', 0, -1), true);
  assert.equal(
    world.orbs.some((o) => o.inSewer === true),
    true,
    'Projéteis lançados no esgoto devem ser marcados com inSewer',
  );

  // Matar mini-chefe do esgoto não altera bandeiras de chefes Z1-Z3 nem libera Z2
  if (sewerBoss) {
    sewerBoss.hp = 1;
    world.orbs.push({
      id: 999999,
      kind: 'arcane',
      x: sewerBoss.x,
      y: 1.1,
      z: sewerBoss.z,
      vx: 0,
      vz: 0,
      damage: 999,
      ttl: 1,
      pierceLeft: 0,
      ricochetLeft: 0,
      hitIds: [],
      inSewer: true,
    });
    world.tick(0.05, 0, 0);
    assert.equal(world.zone1BossDefeated, false);
    assert.equal(world.zone2BossDefeated, false);
    assert.equal(world.zone3BossDefeated, false);
    assert.equal(world.zone2Unlocked, false);
  }
});

test('Cadência vs Velocidade de Ataque e Esquiva Manual (Shift) funcionam conforme atributos', () => {
  const world = new RustMirroredGameWorld('martins', true);
  world.biel.gold = 5000;

  const baseRate = world.getHudSnapshot().fireRate;
  world.buyUpgrade('Cadencia');
  const afterCadenciaRate = world.getHudSnapshot().fireRate;
  assert.ok(afterCadenciaRate > baseRate);

  world.buyUpgrade('VelocidadeDeAtaque');
  const afterVelRate = world.getHudSnapshot().fireRate;
  assert.ok(afterVelRate > afterCadenciaRate);

  // Testar esquiva manual e redução de recarga por Impulso + i-frames por Esquiva
  const baseDashCd = world.getHudSnapshot().dashMaxCooldown ?? 3.6;
  world.buyUpgrade('Impulso');
  world.buyUpgrade('Impulso');
  world.buyUpgrade('Esquiva');
  const boostedDashCd = world.getHudSnapshot().dashMaxCooldown ?? 3.6;
  assert.ok(boostedDashCd < baseDashCd, 'Impulso deve reduzir recarga da esquiva manual');

  assert.equal(world.performDash(1, 0), true);
  assert.ok((world.biel.dashTimer ?? 0) > 0);
  assert.ok((world.biel.invulnTimer ?? 0) >= 0.279);
  assert.equal(world.performDash(1, 0), false, 'Não pode esquivar novamente em recarga');
});

test('Baús de tesouro existem nas Zonas e no Esgoto e escalam com Descoberta', () => {
  const world = new RustMirroredGameWorld('ely', true);
  assert.equal(world.chests.length, WORLD_CHEST_SPECS.length);

  const chestSpec = WORLD_CHEST_SPECS.find((c) => c.zone === 1)!;
  world.biel.x = chestSpec.x;
  world.biel.z = chestSpec.z;
  const openBase = world.openNearbyChest();
  assert.equal(openBase.ok, true);
  assert.ok((openBase.goldEarned ?? 0) > 0);
  assert.ok((openBase.dropsCount ?? 0) >= 1);

  // Não pode reabrir imediatamente
  const retry = world.openNearbyChest();
  assert.equal(retry.ok, false);

  // Descoberta alta aumenta ouro e reduz cooldown de reaparecimento do baú
  const worldDisc = new RustMirroredGameWorld('ely', true);
  worldDisc.biel.gold = 5000;
  for (let i = 0; i < 4; i++) worldDisc.buyUpgrade('Descoberta');
  worldDisc.biel.x = chestSpec.x;
  worldDisc.biel.z = chestSpec.z;
  const openDisc = worldDisc.openNearbyChest();
  assert.equal(openDisc.ok, true);
  assert.ok((openDisc.goldEarned ?? 0) > (openBase.goldEarned ?? 0));
  const discChest = worldDisc.chests.find((c) => c.id === chestSpec.id)!;
  assert.ok(discChest.maxCooldown < 65);
});

test('Serviços pagos na cidade aplicam buffs temporários mesmo com HP cheio', () => {
  const world = new RustMirroredGameWorld('francis', true);
  world.teleportToZone(4);
  world.biel.gold = 500;
  world.biel.hp = world.biel.maxHp; // HP já está cheio

  const baseDmg = world.getHudSnapshot().damage;
  const res = world.applyCityNpcService('heal', 55, 10, 'taverna');
  assert.equal(res.ok, true);
  assert.equal(res.goldSpent, 10);
  assert.equal(res.appliedBuff?.id, 'taverna');
  assert.equal(res.appliedBuff?.duration, CITY_BUFF_META.taverna.duration);

  const buffedDmg = world.getHudSnapshot().damage;
  assert.ok(buffedDmg > baseDmg, 'Buff da Taverna deve aumentar o dano efetivo');

  // Reaplicar imediatamente com >80% restante deve retornar already_full
  const dup = world.applyCityNpcService('heal', 55, 10, 'taverna');
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'already_full');

  // Elixir Arcano reduz recarga mesmo com HP cheio e sem habilidades em cooldown
  const arcano = world.applyCityNpcService('cooldowns', 60, 15, 'arcano');
  assert.equal(arcano.ok, true);
  assert.equal(arcano.appliedBuff?.id, 'arcano');
});

test('inimigos disparam projéteis/ataques telegrafados e chefes entram na Fase 2 abaixo de 50% HP', () => {
  const world = new RustMirroredGameWorld('biel', false);
  world.zone2Unlocked = true;

  // Posiciona jogador próximo ao Titã da Clareira para acionar habilidades e Fase 2
  const titan = world.enemies.find((e) => !e.inSewer && e.kind === 'TitaClareira')!;
  assert.ok(titan);
  world.biel.x = titan.x + 4.5;
  world.biel.z = titan.z;
  titan.actionCooldown = 0;
  titan.hp = Math.floor(titan.maxHp * 0.45);

  world.tick(0.05, 0, 0);

  assert.equal(titan.phase, 2, 'Chefe abaixo de 50% HP deve entrar na Fase 2');
  assert.ok(
    world.events.some((ev) => ev.type === 'BossPhaseChanged' && ev.phase === 2),
    'Deve emitir evento BossPhaseChanged ao entrar na Fase 2',
  );
  assert.ok(
    world.enemyTelegraphs.length > 0 || world.enemyProjectiles.length > 0,
    'Chefe deve gerar ataque telegrafado no chão ou rajada de projéteis',
  );

  // Espectro Ametista nas Ruínas dispara projéteis à distância
  const specter = world.enemies.find((e) => !e.inSewer && e.kind === 'EspectroAmetista')!;
  assert.ok(specter);
  world.biel.x = specter.x + 8.5;
  world.biel.z = specter.z;
  specter.actionCooldown = 0;
  world.tick(0.05, 0, 0);
  assert.ok(
    world.enemyProjectiles.some((p) => p.kind === 'amethyst'),
    'Espectro Ametista deve disparar projétil à distância',
  );
});

test('esquiva não tem chance passiva aleatória e Dash manual concede i-frames contra ataques', () => {
  const world = new RustMirroredGameWorld('biel', false);
  world.biel.gold = 99999;
  for (let i = 0; i < 8; i++) world.buyUpgrade('Esquiva');

  const slime = world.enemies.find((e) => !e.inSewer && e.kind === 'SlimeMusgo')!;
  assert.ok(slime);

  // Sem Dash ativo, jogador sempre toma dano mesmo com Esquiva nível 8
  world.biel.x = slime.x;
  world.biel.z = slime.z;
  world.biel.invulnTimer = 0;
  slime.attackTimer = 0;
  const hpBeforeHit = world.biel.hp;
  world.tick(0.05, 0, 0);
  assert.ok(world.biel.hp < hpBeforeHit, 'Esquiva passiva RNG foi removida: contato sem Dash causa dano');

  // Com Dash manual ativo (i-frames estendidos pelo atributo Esquiva), dano de contato é ignorado
  world.biel.hp = world.biel.maxHp;
  assert.equal(world.performDash(1, 0), true);
  assert.ok((world.biel.invulnTimer ?? 0) > 0.45, 'Esquiva aumenta duração dos i-frames do Dash');
  slime.x = world.biel.x;
  slime.z = world.biel.z;
  slime.attackTimer = 0;
  const hpDuringDash = world.biel.hp;
  world.tick(0.05, 0, 0);
  assert.equal(world.biel.hp, hpDuringDash, 'i-frames do Dash devem bloquear dano');
});

test('combo corpo a corpo de 3 golpes e ondas melee_wave com Multidisparo funcionam para Martins/Ely/Francis', () => {
  const world = new RustMirroredGameWorld('ely', false);
  world.biel.gold = 50000;
  for (let i = 0; i < 8; i++) world.buyUpgrade('Multidisparo');
  world.buyUpgrade('Cadencia');
  world.buyUpgrade('Cadencia');

  const slime = world.enemies.find((e) => !e.inSewer && e.kind === 'SlimeMusgo')!;
  assert.ok(slime);
  slime.hp = 5000;
  slime.maxHp = 5000;

  world.biel.x = slime.x - 1.5;
  world.biel.z = slime.z;
  world.biel.hp = Math.max(10, world.biel.maxHp - 30);

  const steps: number[] = [];
  for (let i = 0; i < 3; i++) {
    world.biel.attackCooldown = 0;
    assert.equal(world.performBasicAttack(1, 0), true);
    const ev = [...world.events].reverse().find((e) => e.type === 'BasicAttack');
    assert.ok(ev && ev.type === 'BasicAttack');
    steps.push(ev.comboStep ?? 0);
  }
  assert.deepEqual(steps, [1, 2, 3], 'Golpes seguidos devem ciclar comboStep 1 -> 2 -> 3');
  assert.ok(
    world.orbs.some((o) => o.kind === 'melee_wave'),
    'Multidisparo corpo a corpo deve disparar ondas melee_wave em vez de orbes genéricos',
  );
  assert.equal(
    world.orbs.some((o) => o.kind === 'arcane'),
    false,
    'Corpo a corpo não deve disparar orbes arcane genéricos',
  );
  // Cura vampírica da Ely: +3 +3 +5 = +11 de vida nos 3 hits
  assert.ok(world.biel.hp >= world.biel.maxHp - 19);
});

test('ciclo Dia/Noite gera criaturas noturnas exclusivas à noite e as recolhe ao amanhecer', () => {
  const world = new RustMirroredGameWorld('martins', false);
  world.setDayNightState(true);

  const slime = world.enemies.find((e) => !e.inSewer && e.kind === 'SlimeMusgo')!;
  const dayDamage = slime.contactDamage;

  // Avança 7.0s (tick limita dt a 0.05s) para disparar spawn noturno na Clareira (>= 6.5s)
  for (let i = 0; i < 140; i++) {
    world.tick(0.05, 0, 0);
  }
  const nocturnal = world.enemies.filter((e) => e.isNocturnal);
  assert.ok(nocturnal.length >= 1, 'Noite deve invocar criaturas noturnas exclusivas');

  // Dano efetivo à noite é maior
  world.biel.x = slime.x;
  world.biel.z = slime.z;
  world.biel.invulnTimer = 0;
  slime.attackTimer = 0;
  const hpBefore = world.biel.hp;
  world.tick(0.05, 0, 0);
  const takenNight = hpBefore - world.biel.hp;
  assert.ok(takenNight > dayDamage, 'Inimigos noturnos causam mais dano à noite');

  // Ao amanhecer, criaturas noturnas ociosas são removidas
  world.biel.x = -10;
  world.biel.z = 10;
  world.setDayNightState(false);
  world.tick(0.05, 0, 0);
  assert.equal(
    world.enemies.filter((e) => e.isNocturnal).length,
    0,
    'Criaturas noturnas ociosas devem desaparecer ao amanhecer',
  );
});

test('curva de custo de upgrades suavizada e Chefes Ascendidos no pós-jogo após concluir as 6 missões', () => {
  const upgradesLvl8 = { ...createInitialUpgrades(), poderArcano: 8 };
  const lvl8Cost = getUpgradeCost(upgradesLvl8, 'PoderArcano');
  const oldCurveCost = Math.round(18 * Math.pow(1.75, 8));
  assert.ok(lvl8Cost < oldCurveCost * 0.4, 'Curva 1.28x deve evitar parede econômica rápida');

  const world = new RustMirroredGameWorld('francis', false);
  assert.equal(world.isEndgameUnlocked(), false);

  for (const id of NPC_ORDER) {
    world.quests[id].status = 'completed';
    world.quests[id].extraStatus = 'completed';
  }
  assert.equal(areAllQuestsCompleted(world.quests), true);
  assert.equal(world.isEndgameUnlocked(), true);

  const titan = world.enemies.find((e) => !e.inSewer && e.kind === 'TitaClareira')!;
  assert.ok(titan);
  const goldBefore = world.biel.gold;
  titan.hp = 1;
  world.orbs.push({
    id: 888888,
    kind: 'arcane',
    x: titan.x,
    y: 1.1,
    z: titan.z,
    vx: 0,
    vz: 0,
    damage: 999,
    ttl: 1,
    pierceLeft: 0,
    ricochetLeft: 0,
    hitIds: [],
  });
  world.tick(0.05, 0, 0);

  assert.ok(world.endgameBossTier >= 1, 'Derrotar chefe no pós-jogo deve elevar o nível de Ascensão');
  assert.ok(world.biel.gold > goldBefore, 'Chefe no pós-jogo deve conceder recompensa extra de Ouro');
  assert.ok(
    world.events.some((e) => e.type === 'EndgameBossDefeated'),
    'Deve emitir evento EndgameBossDefeated',
  );

  // Avança 62.5s (tick limita dt a 0.05s) para cobrir o respawn de 60s do Titã
  for (let i = 0; i < 1250; i++) {
    world.tick(0.05, 0, 0);
  }
  const respawnedTitan = world.enemies.find((e) => !e.inSewer && e.kind === 'TitaClareira')!;
  assert.ok(respawnedTitan);
  assert.ok((respawnedTitan.ascensionTier ?? 0) >= 1, 'Chefe renascido no pós-jogo deve ser Ascendido');
  assert.ok(getBossHudTitle(respawnedTitan).includes('Ascendido'));
});

test('troca de personagem no modo Teste Dev atualiza atributos preservando melhorias e estado', () => {
  const world = RustMirroredGameWorld.createDevTest('biel');
  world.buyUpgrade('Vitalidade');
  world.buyUpgrade('PoderArcano');
  world.teleportToZone(4);
  const posBefore = { x: world.biel.x, z: world.biel.z };
  const goldBefore = world.biel.gold;

  assert.equal(world.switchDevCharacter('baldur'), true);
  assert.equal(world.biel.character, 'baldur');
  assert.equal(world.biel.x, posBefore.x);
  assert.equal(world.biel.z, posBefore.z);
  assert.equal(world.biel.gold, goldBefore);
  assert.equal(world.biel.maxHp, 145 + 20);
  assert.equal(world.biel.damage, 34 + 5);
  assert.equal(world.devTestMode, true);
  assert.equal(world.devInvincible, true);
  assert.equal(world.devEnemiesPassive, true);

  assert.equal(world.switchDevCharacter('anchie'), true);
  assert.equal(world.biel.character, 'anchie');
  assert.equal(world.biel.maxHp, 96 + 20);
  assert.equal(world.biel.damage, 22 + 5);

  const soloWorld = new RustMirroredGameWorld('biel', true);
  assert.equal(soloWorld.switchDevCharacter('baldur'), false);
  assert.equal(soloWorld.biel.character, 'biel');
});

test('Biel usa grimório, tem passiva Margens da Realidade sempre ativa e habilidades exclusivas sem afetar outros heróis', () => {
  assert.ok(CHARACTERS.biel.attackDescription.toLowerCase().includes('grimório'));
  assert.equal(BIEL_PASSIVE_META.name, 'Margens da Realidade');
  assert.equal(getHeroSkillMeta('biel', 'bolaDeFogo').name, 'Herbário de Bolso');
  assert.equal(getHeroSkillMeta('biel', 'estacaDeGelo').name, 'Dois Pontos no Espaço');
  assert.equal(getHeroSkillMeta('biel', 'laminaDeAgua').name, 'Nota Sobre o Instante');
  assert.equal(getHeroSkillMeta('biel', 'chuvaDePedras').name, 'Axioma da Realidade');

  // Outros heróis mantêm suas habilidades originais intactas
  assert.equal(getHeroSkillMeta('ariana', 'bolaDeFogo').name, 'Estrela Onírica');
  assert.equal(getHeroSkillMeta('ely', 'bolaDeFogo').name, 'Orbe Carmesim');

  const world = new RustMirroredGameWorld('biel', false);
  world.biel.gold = 5000;
  for (const id of BIEL_SKILL_ORDER) {
    assert.equal(world.buySkill(id).ok, true);
  }

  // Q — Herbário de Bolso: atravessa tropa comum, para em chefe e permite reativar antecipado
  const mob = world.enemies.find((e) => !e.inSewer && !e.isBoss && e.zone === 1)!;
  const titan = world.enemies.find((e) => !e.inSewer && e.isBoss && e.zone === 1)!;
  assert.ok(mob && titan);
  mob.hp = 800;
  mob.maxHp = 800;
  titan.hp = 1500;
  titan.maxHp = 1500;

  world.biel.x = -12;
  world.biel.z = 12;
  mob.x = -9;
  mob.z = 12;
  titan.x = -5;
  titan.z = 12;

  assert.equal(world.useBielSkill('bolaDeFogo', 1, 0), true);
  assert.equal(world.getHudSnapshot().bielSkillRecast?.seedActive, true);
  // Semente dispara e atravessa o inimigo comum sem desaparecer no primeiro contato
  world.tick(0.25, 0, 0);
  const activeSeed = world.orbs.find((o) => o.kind === 'herbario_seed');
  assert.ok(activeSeed, 'Semente atravessa tropas comuns sem desaparecer no primeiro contato');
  // Reativar Q antecipa germinação e aplica Semente (passiva sempre ativa)
  mob.x = activeSeed.x + 1.4;
  mob.z = activeSeed.z;
  assert.equal(world.useBielSkill('bolaDeFogo', 1, 0), true);
  assert.ok((mob.bielAnnotations?.semente ?? 0) > 0, 'Passiva Margens da Realidade deve aplicar Semente');
  assert.ok((mob.rootTimer ?? 0) > 0, 'Germinação espalha raízes ao redor');
});

test('Biel W (portais), E (retorno temporal sem curar) e todas as 4 correlações da passiva funcionam', () => {
  const world = new RustMirroredGameWorld('biel', false);
  world.biel.gold = 5000;
  for (const id of BIEL_SKILL_ORDER) world.buySkill(id);

  // W — Dois Pontos no Espaço: 1º lançamento Portal A, 2º lançamento Portal B
  world.biel.x = -14;
  world.biel.z = 12;
  assert.equal(world.useBielSkill('estacaDeGelo', 1, 0, 2), true);
  assert.equal(world.getHudSnapshot().bielSkillRecast?.portalAwaitingB, true);
  assert.equal(world.useBielSkill('estacaDeGelo', 1, 0, 8), true);
  assert.equal(world.getHudSnapshot().bielSkillRecast?.portalAwaitingB, false);
  assert.equal(world.bielPortals.length, 1);

  const portal = world.bielPortals[0];
  assert.ok(portal.bx !== undefined && portal.bz !== undefined);

  // Interação Q + W: semente atravessa Portal A e sai pelo Portal B com velocidade e raio aumentados
  world.biel.x = portal.ax - 2.0;
  world.biel.z = portal.az;
  assert.equal(world.useBielSkill('bolaDeFogo', 1, 0), true);
  const seedInitialVx = world.orbs.find((o) => o.kind === 'herbario_seed')!.vx;
  for (let i = 0; i < 4; i++) world.tick(0.05, 0, 0);
  const empoweredSeed = world.orbs.find((o) => o.kind === 'herbario_seed')!;
  assert.ok(empoweredSeed.portalCrossed, 'Semente deve atravessar o portal W');
  assert.ok(empoweredSeed.vx > seedInitialVx * 1.4, 'Velocidade da semente aumenta após cruzar portal W');
  world.useBielSkill('bolaDeFogo', 1, 0); // limpa semente ativa

  // Biel atravessa Portal A e sai perto do Portal B
  world.biel.x = portal.ax;
  world.biel.z = portal.az;
  world.tick(0.05, 0, 0);
  assert.ok(Math.hypot(world.biel.x - portal.bx!, world.biel.z - portal.bz!) < 2.2);

  // Inimigo atravessa Portal B -> lentidão + anotação Coordenada
  const mob = world.enemies.find((e) => !e.inSewer && !e.isBoss && e.zone === 1)!;
  mob.hp = 1200;
  mob.maxHp = 1200;
  mob.x = portal.bx!;
  mob.z = portal.bz!;
  mob.portalCooldown = 0;
  world.tick(0.05, 0, 0);
  assert.ok((mob.slowTimer ?? 0) > 0, 'Inimigo que atravessa portal W recebe lentidão');
  assert.ok((mob.bielAnnotations?.coordenada ?? 0) > 0, 'Inimigo recebe anotação Coordenada');

  // E — Nota Sobre o Instante: registra posição, não restaura HP e retorna ao reativar
  const targetEnemy = world.enemies.find((e) => !e.inSewer && !e.isBoss && e.id !== mob.id)!;
  targetEnemy.hp = 1000;
  targetEnemy.maxHp = 1000;
  targetEnemy.x = -12;
  targetEnemy.z = 18;
  world.biel.x = -15;
  world.biel.z = 18;
  world.biel.bielSkillCooldowns!.laminaDeAgua = 0;
  assert.equal(world.useBielSkill('laminaDeAgua', 1, 0, 3), true);
  assert.ok(targetEnemy.bielTemporalMark, 'E deve registrar posição do alvo');
  assert.ok((targetEnemy.bielAnnotations?.instante ?? 0) > 0, 'E aplica anotação Instante');
  const hpAfterE = targetEnemy.hp;
  assert.ok(hpAfterE < 1000);
  // Move inimigo para longe durante o efeito
  targetEnemy.x = -5;
  targetEnemy.z = 22;
  // Reativar E retorna apenas a posição, sem restaurar HP
  assert.equal(world.useBielSkill('laminaDeAgua', 1, 0), true);
  assert.equal(targetEnemy.x, -12);
  assert.equal(targetEnemy.z, 18);
  assert.equal(targetEnemy.hp, hpAfterE, 'Nota Sobre o Instante não restaura vida');

  // Limpa portais antes de testar correlações isoladas
  world.bielPortals = [];

  // 1) Correlação Jardim Impossível (Semente + Coordenada)
  world.events.length = 0;
  mob.bielAnnotations = { semente: 6, coordenada: 6 };
  world.biel.bielSkillCooldowns!.bolaDeFogo = 0;
  world.biel.x = mob.x - 1.5;
  world.biel.z = mob.z;
  world.useBielSkill('bolaDeFogo', 1, 0);
  world.tick(0.05, 0, 0);
  world.useBielSkill('bolaDeFogo', 1, 0); // germina sobre mob
  assert.ok(
    world.events.some((e) => e.type === 'BielCorrelationTriggered' && e.correlation === 'jardim_impossivel'),
    'Semente + Coordenada deve disparar Jardim Impossível',
  );

  // 2) Correlação Floração Prematura (Semente + Instante)
  world.events.length = 0;
  mob.bielAnnotations = { semente: 6, instante: 6 };
  world.biel.bielSkillCooldowns!.bolaDeFogo = 0;
  world.useBielSkill('bolaDeFogo', 1, 0);
  world.tick(0.05, 0, 0);
  world.useBielSkill('bolaDeFogo', 1, 0);
  assert.ok(
    world.events.some((e) => e.type === 'BielCorrelationTriggered' && e.correlation === 'floracao_prematura'),
    'Semente + Instante deve disparar Floração Prematura',
  );

  // 3) Correlação Paradoxo Espacial (Coordenada + Instante -> transporta à posição do portal)
  world.events.length = 0;
  mob.bielAnnotations = { coordenada: 6, instante: 6, coordPortalX: -18, coordPortalZ: 10 };
  world.biel.bielSkillCooldowns!.laminaDeAgua = 0;
  world.biel.x = mob.x - 2.0;
  world.biel.z = mob.z;
  assert.equal(world.useBielSkill('laminaDeAgua', 1, 0, 2), true);
  assert.ok(
    world.events.some((e) => e.type === 'BielCorrelationTriggered' && e.correlation === 'paradoxo_espacial'),
    'Coordenada + Instante deve disparar Paradoxo Espacial',
  );
  assert.ok(Math.hypot(mob.x - -18, mob.z - 10) < 0.5, 'Paradoxo Espacial transporta ao portal da marca');

  // 4) R — Axioma da Realidade: janela de 2,5s permite preparar 3 anotações e detonar Tese Completa potencializada + eco no portal W
  world.events.length = 0;
  const rEnemy = world.enemies.find((e) => !e.inSewer && !e.isBoss && e.zone === 1 && e.hp > 0)!;
  rEnemy.hp = 3000;
  rEnemy.maxHp = 3000;
  rEnemy.x = -9.5;
  rEnemy.z = 6;
  const portalTwinEnemy = world.enemies.find((e) => !e.inSewer && !e.isBoss && e.id !== rEnemy.id && e.hp > 0)!;
  portalTwinEnemy.hp = 1500;
  portalTwinEnemy.maxHp = 1500;

  // Posiciona portal W com A dentro do R (-12, 6) e B distante (-24, 6)
  world.bielPortals = [
    {
      ownerId: 'local',
      ax: -12,
      az: 6,
      bx: -24,
      bz: 6,
      awaitingB: false,
      ttl: 12,
      maxTtl: 12,
    },
  ];
  portalTwinEnemy.x = -24;
  portalTwinEnemy.z = 6;
  portalTwinEnemy.portalCooldown = 5;
  const twinHpBefore = portalTwinEnemy.hp;

  world.biel.x = -15;
  world.biel.z = 6;
  world.biel.bielSkillCooldowns!.chuvaDePedras = 0;
  assert.equal(world.useBielSkill('chuvaDePedras', 1, 0, 3), true);
  // Dentro de R, o inimigo pode acumular as 3 anotações antes da detonação
  rEnemy.bielAnnotations = { semente: 6, coordenada: 6, instante: 6 };
  // Avança 2.55s para detonar o Axioma da Realidade
  for (let i = 0; i < 51; i++) {
    world.tick(0.05, 0, 0);
  }
  assert.ok(
    world.events.some(
      (e) =>
        e.type === 'BielCorrelationTriggered' &&
        e.correlation === 'tese_completa' &&
        e.empowered === true,
    ),
    'R com 3 anotações deve disparar Tese Completa potencializada',
  );
  assert.ok((rEnemy.suspendTimer ?? 0) > 0, 'Tese Completa suspende o inimigo');
  assert.ok(portalTwinEnemy.hp < twinHpBefore, 'Portal dentro do R deve ecoar a ruptura na outra ponta');
});

test('Francis passiva Coração de Granito: +50 HP, escala por vida máxima, 5 acúmulos curam e causam dano bônus', () => {
  const world = new RustMirroredGameWorld('francis');
  assert.equal(
    world.biel.maxHp,
    CHARACTERS.francis.baseHp + 50,
    'Francis deve iniciar com +50 de Vida Máxima da passiva',
  );

  // Compra todas as skills para liberar testes diretos
  world.biel.unlockedSkills = ['bolaDeFogo', 'estacaDeGelo', 'laminaDeAgua', 'chuvaDePedras'];
  world.biel.equippedSkills = ['bolaDeFogo', 'estacaDeGelo', 'laminaDeAgua', 'chuvaDePedras'];

  // Inimigo próximo para receber ataque básico normal vs ataque com 5 acúmulos
  const target = world.enemies.find((e) => e.zone === 1 && !e.isBoss)!;
  target.x = world.biel.x + 1.6;
  target.z = world.biel.z;
  target.hp = 2000;
  target.maxHp = 2000;
  world.biel.attackCooldown = 0;
  assert.equal(world.performBasicAttack(1, 0), true);
  const normalDealt = 2000 - target.hp;
  assert.ok(
    normalDealt > CHARACTERS.francis.baseDamage,
    'Ataque básico de Francis deve causar dano adicional pela vida máxima',
  );

  // Reduz HP e acumula 5 fragmentos de granito via Q / dano recebido
  world.biel.hp = world.biel.maxHp - 40;
  world.biel.francisGraniteStacks = 5;
  world.biel.attackCooldown = 0;
  const hpBeforeBurst = world.biel.hp;
  const enemyHpBeforeBurst = target.hp;
  assert.equal(world.performBasicAttack(1, 0), true);
  const burstDealt = enemyHpBeforeBurst - target.hp;
  assert.equal(world.biel.francisGraniteStacks, 0, '5 fragmentos são consumidos no ataque básico');
  assert.ok(burstDealt > normalDealt * 1.4, 'Golpe com 5 fragmentos deve causar dano extra significativo');
  assert.ok(world.biel.hp > hpBeforeBurst, 'Golpe com 5 fragmentos deve curar Francis');
  assert.ok(
    world.events.some((e) => e.type === 'FrancisGraniteBurst'),
    'Deve emitir FrancisGraniteBurst ao consumir 5 fragmentos',
  );
});

test('Francis Q Impacto Sísmico: cone com dano bônus no centro, lentidão e acúmulos de granito', () => {
  const world = new RustMirroredGameWorld('francis');
  world.biel.unlockedSkills = ['bolaDeFogo'];
  world.biel.equippedSkills = ['bolaDeFogo'];
  world.biel.francisGraniteStacks = 0;

  const mobs = world.enemies.filter((e) => e.zone === 1 && !e.isBoss);
  assert.ok(mobs.length >= 2);
  const centerMob = mobs[0];
  const edgeMob = mobs[1];
  centerMob.hp = 1000;
  centerMob.maxHp = 1000;
  edgeMob.hp = 1000;
  edgeMob.maxHp = 1000;

  // Center mob bem na frente (dist 2.0), edge mob na borda lateral do cone (~32 graus, dist 4.5)
  centerMob.x = world.biel.x + 2.0;
  centerMob.z = world.biel.z;
  edgeMob.x = world.biel.x + 3.8;
  edgeMob.z = world.biel.z + 2.4;

  assert.equal(world.useBielSkill('bolaDeFogo', 1, 0, 4), true);
  const dmgCenter = 1000 - centerMob.hp;
  const dmgEdge = 1000 - edgeMob.hp;
  assert.ok(dmgCenter > dmgEdge && dmgEdge > 0, 'Centro do Impacto Sísmico deve causar mais dano que a borda');
  assert.ok((centerMob.slowTimer ?? 0) > 0, 'Inimigo atingido pelo Q deve sofrer lentidão');
  assert.ok((world.biel.francisGraniteStacks ?? 0) >= 2, 'Acertar campeão/inimigo no Q concede fragmentos de granito');
  assert.ok(world.events.some((e) => e.type === 'FrancisSeismicSlam'));
});

test('Francis W Pele da Montanha e E Investida Tectônica: escudo, resistência, estilhaço e colisão com parede/chefe', () => {
  const world = new RustMirroredGameWorld('francis');
  world.biel.unlockedSkills = ['estacaDeGelo', 'laminaDeAgua'];
  world.biel.equippedSkills = ['estacaDeGelo', 'laminaDeAgua'];

  // W: Pele da Montanha concede escudo, reduz dano e explode quando acaba
  world.biel.x = 0;
  world.biel.z = -5;
  const enemy = world.enemies.find((e) => e.zone === 1 && !e.isBoss)!;
  enemy.x = world.biel.x + 1.5;
  enemy.z = world.biel.z;
  enemy.hp = 1000;
  enemy.maxHp = 1000;

  assert.equal(world.useBielSkill('estacaDeGelo', 1, 0, 1), true);
  assert.ok((world.biel.francisMountainShield ?? 0) > 0, 'W deve conceder escudo temporário');
  assert.ok((world.biel.francisMountainSkinTimer ?? 0) > 0, 'W deve ativar resistência temporária');

  // Avança tempo até W expirar e liberar fragmentos de pedra
  for (let i = 0; i < 120; i++) {
    world.tick(0.05, 0, 0);
  }
  assert.ok(enemy.hp < 1000, 'Ao encerrar Pele da Montanha, fragmentos devem causar dano leve ao redor');

  // E: Investida Tectônica colide com parede e explode pedras
  world.biel.x = 20.5; // próximo da borda leste da Clareira (~21.5)
  world.biel.z = 0;
  enemy.x = 21.0;
  enemy.z = 0;
  const hpBeforeWall = enemy.hp;
  assert.equal(world.useBielSkill('laminaDeAgua', 1, 0, 6), true);
  let wallEventSeen = false;
  for (let i = 0; i < 12; i++) {
    world.tick(0.05, 0, 0);
    if (world.events.some((e) => e.type === 'FrancisTectonicCrash' && e.wallHit === true)) {
      wallEventSeen = true;
    }
  }
  assert.equal(wallEventSeen, true, 'Investida Tectônica contra parede deve gerar explosão de pedras');
  assert.ok(enemy.hp < hpBeforeWall, 'Explosão de parede do E deve causar dano em inimigos próximos');

  // E contra Chefe interrompe a investida e causa dano direto
  world.biel.bielSkillCooldowns!.laminaDeAgua = 0;
  world.biel.x = 0;
  world.biel.z = 0;
  const boss = world.enemies.find((e) => e.zone === 1 && e.isBoss)!;
  boss.x = 2.0;
  boss.z = 0;
  boss.hp = 1500;
  boss.maxHp = 1500;
  assert.equal(world.useBielSkill('laminaDeAgua', 1, 0, 5), true);
  let bossCrashSeen = false;
  for (let i = 0; i < 10; i++) {
    world.tick(0.05, 0, 0);
    if (world.events.some((e) => e.type === 'FrancisTectonicCrash' && e.wallHit === false)) {
      bossCrashSeen = true;
    }
  }
  assert.equal(bossCrashSeen, true, 'Colidir com chefe no E deve interromper o avanço com impacto');
  assert.ok(boss.hp < 1500, 'Impacto do E no chefe deve causar dano');
});

test('Francis R Despertar do Colosso: transfere atributos, controle remoto de Q/W/E, recolher e Exaustão ao destruir', () => {
  const world = new RustMirroredGameWorld('francis');
  world.biel.unlockedSkills = ['bolaDeFogo', 'estacaDeGelo', 'laminaDeAgua', 'chuvaDePedras'];
  world.biel.equippedSkills = ['bolaDeFogo', 'estacaDeGelo', 'laminaDeAgua', 'chuvaDePedras'];
  world.biel.upgrades.vitalidade = 3;
  world.biel.maxHp = CHARACTERS.francis.baseHp + 50 + 3 * 20;
  world.biel.hp = world.biel.maxHp;

  const anchorX = world.biel.x;
  const anchorZ = world.biel.z;
  assert.equal(world.useBielSkill('chuvaDePedras', 1, 0, 3), true);
  assert.ok(world.biel.francisColossus?.active, 'R deve invocar o Colosso ativo');
  assert.equal(
    world.biel.maxHp,
    CHARACTERS.francis.baseHp,
    'Vida bônus deve ser transferida para o Colosso, deixando Francis com HP base',
  );
  assert.ok(
    world.biel.francisColossus!.maxHp > CHARACTERS.francis.baseHp * 1.4,
    'Colosso deve receber vida elevada + bônus transferido',
  );

  // Movimento remoto move o Colosso enquanto Francis permanece imóvel no ponto de canalização
  const colStartX = world.biel.francisColossus!.x;
  world.tick(0.05, 1, 0);
  world.tick(0.05, 1, 0);
  assert.equal(world.biel.x, anchorX, 'Corpo de Francis permanece imóvel durante controle remoto');
  assert.equal(world.biel.z, anchorZ);
  assert.ok(world.biel.francisColossus!.x > colStartX, 'Colosso se move com os controles do jogador');

  // Habilidades Q/W/E do Colosso + ataque básico do Colosso
  const mob = world.enemies.find((e) => e.zone === 1 && !e.isBoss)!;
  mob.x = world.biel.francisColossus!.x + 2.0;
  mob.z = world.biel.francisColossus!.z;
  mob.hp = 2000;
  mob.maxHp = 2000;

  world.biel.attackCooldown = 0;
  assert.equal(world.performBasicAttack(1, 0), true);
  assert.ok(mob.hp < 2000, 'Ataque básico do Colosso causa dano');
  assert.equal(world.useBielSkill('bolaDeFogo', 1, 0, 2), true, 'Q do Colosso (Punho da Ruína)');
  assert.equal(world.useBielSkill('estacaDeGelo', 1, 0, 2), true, 'W do Colosso (Fortaleza Viva)');
  assert.ok((world.biel.francisColossus!.shield ?? 0) > 0, 'Fortaleza Viva concede escudo ao Colosso');
  assert.equal(world.useBielSkill('laminaDeAgua', 1, 0, 4), true, 'E do Colosso (Passos da Montanha)');

  // Reativar R recolhe o Colosso sem Exaustão
  assert.equal(world.useBielSkill('chuvaDePedras', 1, 0, 2), true);
  assert.equal(world.biel.francisColossus, null);
  assert.equal(world.biel.francisExhaustionTimer ?? 0, 0, 'Recolher normalmente não aplica Exaustão');
  assert.equal(
    world.biel.maxHp,
    CHARACTERS.francis.baseHp + 50 + 3 * 20,
    'Vida bônus deve retornar a Francis ao encerrar o Colosso',
  );

  // Se o Colosso for destruído (HP <= 0), controle retorna imediatamente com Exaustão
  world.biel.bielSkillCooldowns!.chuvaDePedras = 0;
  assert.equal(world.useBielSkill('chuvaDePedras', 1, 0, 3), true);
  const reSummoned = world.biel.francisColossus as FrancisColossusState | null;
  assert.ok(reSummoned?.active);

  // Cria projétil inimigo letal sobre o Colosso para destruí-lo durante o tick
  world.enemyProjectiles.push({
    id: 999999,
    kind: 'boss_emerald',
    x: reSummoned!.x,
    y: 1.0,
    z: reSummoned!.z,
    vx: 0,
    vz: 0,
    radius: 1.2,
    ttl: 1.0,
    damage: 99999,
    inSewer: false,
  });
  world.tick(0.05, 0, 0);
  assert.equal(world.biel.francisColossus, null, 'Colosso destruído deve encerrar o controle remoto');
  assert.ok((world.biel.francisExhaustionTimer ?? 0) > 0, 'Destruição do Colosso aplica Exaustão em Francis');
  assert.ok(
    world.events.some((e) => e.type === 'FrancisColossusReturn' && e.exhausted === true),
    'Deve emitir FrancisColossusReturn com exhausted=true',
  );
});

test('Martins Passiva Cadência Ancestral: acúmulos, velocidade de ataque, golpe fortalecido e decaimento gradual', () => {
  assert.equal(MARTINS_PASSIVE_META.name, 'Cadência Ancestral');
  const world = new RustMirroredGameWorld('martins');
  const mob = world.enemies.find((e) => e.zone === 1 && !e.isBoss)!;
  mob.hp = 2000;
  mob.maxHp = 2000;
  mob.x = world.biel.x + 1.5;
  mob.z = world.biel.z;

  // Acertar ataques básicos acumula até 5 cargas e reduz attackCooldown progressivamente
  const hpBefore = mob.hp;
  assert.equal(world.performBasicAttack(1, 0), true);
  const dmg1 = hpBefore - mob.hp;
  const cdAt1 = world.biel.attackCooldown;
  assert.equal(world.biel.martinsCadenceStacks, 1);

  for (let s = 2; s <= 5; s++) {
    world.biel.attackCooldown = 0;
    mob.x = world.biel.x + 1.5;
    mob.z = world.biel.z;
    assert.equal(world.performBasicAttack(1, 0), true);
    assert.equal(world.biel.martinsCadenceStacks, s);
  }
  assert.ok(world.biel.attackCooldown < cdAt1, 'Mais cargas de Cadência devem acelerar os ataques básicos');

  // Com 5 cargas: errar um golpe NÃO desperdiça as cargas na hora
  world.biel.attackCooldown = 0;
  assert.equal(world.performBasicAttack(-1, 0), true);
  assert.equal(world.biel.martinsCadenceStacks, 5);

  // Acertar com 5 cargas consome, causa dano extra, cura e emite MartinsEmpoweredHit com a forma anterior
  world.biel.hp = world.biel.maxHp - 50;
  const hpHeroBefore = world.biel.hp;
  const expectedForm = world.biel.martinsLastStrikeForm;
  const mobHpBeforeEmp = mob.hp;
  world.biel.attackCooldown = 0;
  mob.x = world.biel.x + 1.5;
  mob.z = world.biel.z;
  assert.equal(world.performBasicAttack(1, 0), true);
  const empDmg = mobHpBeforeEmp - mob.hp;
  assert.equal(world.biel.martinsCadenceStacks, 0, 'Golpe fortalecido consome as 5 cargas');
  assert.ok(empDmg > dmg1 * 1.4, 'Golpe fortalecido deve causar dano adicional');
  assert.ok(world.biel.hp > hpHeroBefore, 'Golpe fortalecido deve recuperar vida');
  const empEvt = world.events.find((e) => e.type === 'MartinsEmpoweredHit');
  assert.ok(empEvt && empEvt.type === 'MartinsEmpoweredHit');
  assert.equal(empEvt.form, expectedForm);

  // Decaimento gradual após ficar segundos sem acertar
  world.biel.martinsCadenceStacks = 3;
  world.biel.martinsCadenceTimer = 0.1;
  for (let i = 0; i < 25; i++) {
    world.tick(0.1, 0, 0);
  }
  assert.ok((world.biel.martinsCadenceStacks ?? 0) < 3, 'Cargas devem desaparecer gradualmente ao ficar sem acertar');
});

test('Martins Q Sequência de Capoeira: 3 golpes com reativação acelerada e +1 Cadência ao acertar os 3 no mesmo alvo', () => {
  const world = new RustMirroredGameWorld('martins');
  world.biel.unlockedSkills = ['bolaDeFogo'];
  world.biel.equippedSkills = ['bolaDeFogo'];

  const mob = world.enemies.find((e) => e.zone === 1 && !e.isBoss)!;
  mob.hp = 2000;
  mob.maxHp = 2000;
  mob.x = world.biel.x + 1.6;
  mob.z = world.biel.z;

  // 1º golpe (soco rápido)
  assert.equal(world.useBielSkill('bolaDeFogo', 1, 0, 2), true);
  const dmgAfter1 = 2000 - mob.hp;
  assert.equal(world.biel.martinsCapoeiraStep, 1);

  // Reativar Q imediatamente dispara o 2º golpe (cotovelada com dano maior)
  mob.x = world.biel.x + 1.6;
  mob.z = world.biel.z;
  assert.equal(world.useBielSkill('bolaDeFogo', 1, 0, 2), true);
  const dmgAfter2 = 2000 - mob.hp - dmgAfter1;
  assert.equal(world.biel.martinsCapoeiraStep, 2);
  assert.ok(dmgAfter2 > dmgAfter1, '2º golpe (cotovelada) deve causar mais dano que o 1º');

  // Reativar Q novamente dispara o 3º golpe (chute em área + empurrão + 1 carga de Cadência)
  mob.x = world.biel.x + 1.6;
  mob.z = world.biel.z;
  const mobXBeforeKick = mob.x;
  assert.equal(world.useBielSkill('bolaDeFogo', 1, 0, 2), true);
  assert.equal(world.biel.martinsCapoeiraStep, 0);
  assert.ok(mob.x > mobXBeforeKick, '3º golpe (chute circular) deve empurrar o inimigo');
  assert.equal(world.biel.martinsCadenceStacks, 1, 'Acertar todos os 3 golpes no mesmo alvo concede 1 Cadência');
});

test('Martins W Guarda de Ferro: bloqueia dano frontal, não bloqueia pelas costas e libera Contra-ataque (+2 Cadência)', () => {
  const world = new RustMirroredGameWorld('martins');
  world.biel.unlockedSkills = ['estacaDeGelo'];
  world.biel.equippedSkills = ['estacaDeGelo'];
  world.biel.x = 0;
  world.biel.z = 0;

  // Guarda voltada para +X
  assert.equal(world.useBielSkill('estacaDeGelo', 1, 0, 2), true);
  assert.ok((world.biel.martinsGuardTimer ?? 0) > 0);

  // Ataque vindo de trás (-X) NÃO é bloqueado
  const hpBeforeBack = world.biel.hp;
  world.enemyProjectiles.push({
    id: 88001,
    kind: 'amethyst',
    x: -0.4,
    y: 1,
    z: 0,
    vx: 5,
    vz: 0,
    radius: 0.9,
    damage: 30,
    ttl: 1,
    inSewer: false,
  });
  world.tick(0.05, 0, 0);
  const backDmg = hpBeforeBack - world.biel.hp;
  assert.equal(world.biel.martinsGuardBlocked, false, 'Ataque pelas costas não deve ativar o bloqueio frontal');

  // Ataque vindo da frente (+X) É bloqueado e reduzido
  const hpBeforeFront = world.biel.hp;
  world.biel.invulnTimer = 0;
  world.enemyProjectiles.push({
    id: 88002,
    kind: 'amethyst',
    x: 0.4,
    y: 1,
    z: 0,
    vx: -5,
    vz: 0,
    radius: 0.9,
    damage: 30,
    ttl: 1,
    inSewer: false,
  });
  world.tick(0.05, 0, 0);
  const frontDmg = hpBeforeFront - world.biel.hp;
  assert.ok(frontDmg < backDmg, 'Dano frontal durante Guarda de Ferro deve ser reduzido');
  assert.equal(world.biel.martinsGuardBlocked, true, 'Bloqueio bem-sucedido libera Contra-ataque');
  assert.ok((world.biel.martinsGuardCounterTimer ?? 0) > 0);

  // Reativar W executa Contra-ataque e concede +2 Cadência ao acertar
  const mob = world.enemies.find((e) => e.zone === 1 && !e.isBoss)!;
  mob.x = world.biel.x + 1.5;
  mob.z = world.biel.z;
  mob.hp = 1500;
  mob.maxHp = 1500;
  assert.equal(world.useBielSkill('estacaDeGelo', 1, 0, 2), true);
  assert.ok(mob.hp < 1500, 'Contra-ataque deve causar dano elevado');
  assert.equal(world.biel.martinsCadenceStacks, 2, 'Contra-ataque bem-sucedido concede 2 cargas de Cadência');
});

test('Martins E Passo Entre Mundos: teleporte, onda de energia, alcance extra e preserva 5 cargas', () => {
  const world = new RustMirroredGameWorld('martins');
  world.biel.unlockedSkills = ['laminaDeAgua'];
  world.biel.equippedSkills = ['laminaDeAgua'];
  world.biel.x = 0;
  world.biel.z = 0;
  world.biel.martinsCadenceStacks = 5;
  world.biel.martinsCadenceTimer = 4.0;

  const mob = world.enemies.find((e) => e.zone === 1 && !e.isBoss)!;
  mob.x = 6.0;
  mob.z = 0;
  mob.hp = 1500;
  mob.maxHp = 1500;

  assert.equal(world.useBielSkill('laminaDeAgua', 1, 0, 6), true);
  assert.ok(world.biel.x > 4.5, 'E deve teleportar Martins até a posição alvo');
  assert.ok(mob.hp < 1500, 'Onda de energia ao surgir deve causar dano ao inimigo próximo');
  assert.equal(world.biel.martinsCadenceStacks, 5, 'Passo Entre Mundos deve preservar as 5 cargas de Cadência');
  assert.ok((world.biel.martinsStepReachBuffTimer ?? 0) > 0, 'Surgir perto do alvo aumenta alcance do próximo básico');
  assert.ok(world.events.some((e) => e.type === 'MartinsWorldStep' && e.rangeBuffed));

  // Próximo ataque básico aproveita o alcance estendido mesmo a 3.4m
  world.biel.attackCooldown = 0;
  mob.x = world.biel.x + 3.4;
  mob.z = world.biel.z;
  const hpBeforeLongPunch = mob.hp;
  assert.equal(world.performBasicAttack(1, 0), true);
  assert.ok(mob.hp < hpBeforeLongPunch, 'Buff do E permite acertar ataque básico com maior alcance');
  assert.equal(world.biel.martinsStepReachBuffTimer, 0, 'Buff de alcance é consumido no ataque básico');
});

test('Martins R Roda de Combate: direcionável pelo cursor, bônus com 5 cargas, sem invulnerabilidade e interrompida por controle', () => {
  const world = new RustMirroredGameWorld('martins');
  world.biel.unlockedSkills = ['chuvaDePedras'];
  world.biel.equippedSkills = ['chuvaDePedras'];
  world.biel.martinsCadenceStacks = 5;

  const mobNorth = world.enemies.find((e) => e.zone === 1 && !e.isBoss)!;
  mobNorth.x = world.biel.x;
  mobNorth.z = world.biel.z - 2.2;
  mobNorth.hp = 2000;
  mobNorth.maxHp = 2000;

  assert.equal(world.useBielSkill('chuvaDePedras', 1, 0, 2), true);
  assert.ok((world.biel.martinsUltTimer ?? 0) > 0);
  assert.equal(world.biel.martinsUltEmpowered, true, 'Iniciar R com 5 cargas ativa bônus no golpe final');
  assert.equal(world.biel.invulnTimer ?? 0, 0, 'Roda de Combate não concede invulnerabilidade');

  // Cursor aponta para o Norte (-Z)
  world.updateMartinsRodaAim(0, -1);
  for (let i = 0; i < 40; i++) {
    world.tick(0.05, 0, 0);
  }
  assert.ok(mobNorth.hp < 2000, 'Roda direcionada para o cursor deve atingir inimigos na direção apontada');

  // Se sofrer controle durante a Roda de Combate, ela é interrompida
  world.biel.bielSkillCooldowns!.chuvaDePedras = 0;
  assert.equal(world.useBielSkill('chuvaDePedras', 1, 0, 2), true);
  assert.ok((world.biel.martinsUltTimer ?? 0) > 0);
  assert.equal(world.applyPlayerCrowdControl(), true);
  assert.equal(world.biel.martinsUltTimer, 0, 'Controle deve interromper a Roda de Combate');
  assert.ok(world.events.some((e) => e.type === 'MartinsRodaInterrupted'));
});

test('Taiga Passiva Instinto da Divindade: essência corpo a corpo > distância, participação em eliminação, transformação permanente e reset ao trocar', () => {
  assert.equal(TAIGA_PASSIVE_META.name, 'Instinto da Divindade');
  const world = new RustMirroredGameWorld('taiga');
  world.biel.unlockedSkills = ['bolaDeFogo', 'estacaDeGelo', 'laminaDeAgua', 'chuvaDePedras'];
  world.biel.equippedSkills = ['bolaDeFogo', 'estacaDeGelo', 'laminaDeAgua', 'chuvaDePedras'];

  const meleeMob = world.enemies.find((e) => e.zone === 1 && !e.isBoss)!;
  meleeMob.hp = 2000;
  meleeMob.maxHp = 2000;
  meleeMob.x = world.biel.x + 1.8;
  meleeMob.z = world.biel.z;

  // Golpe básico corpo a corpo concede 0.1% (1% a cada 10 ataques/habilidades)
  assert.equal(world.performBasicAttack(1, 0), true);
  const essenceAfterMelee = world.biel.taigaEssence ?? 0;
  assert.ok(
    Math.abs(essenceAfterMelee - 0.1) < 1e-6,
    'Golpe corpo a corpo deve conceder 0.1% de Essência da Caçada',
  );

  // 10 ataques/habilidades corpo a corpo acumulam exatamente 1% de essência
  for (let i = 1; i < 10; i++) {
    world.biel.attackCooldown = 0;
    meleeMob.hp = 2000;
    meleeMob.x = world.biel.x + 1.8;
    meleeMob.z = world.biel.z;
    assert.equal(world.performBasicAttack(1, 0), true);
  }
  assert.equal(
    world.getHudSnapshot().taigaEssence,
    1,
    '10 ataques corpo a corpo devem conceder 1% de Essência no HUD',
  );

  // Ranged/borda de habilidade à distância (R em 4.2m + impactX 2.35 => >3.6m) concede menos essência por golpe (0.05 vs 0.1)
  const worldRanged = new RustMirroredGameWorld('taiga');
  worldRanged.biel.unlockedSkills = ['chuvaDePedras'];
  worldRanged.biel.equippedSkills = ['chuvaDePedras'];
  const farMob = worldRanged.enemies.find((e) => e.zone === 1 && !e.isBoss)!;
  farMob.hp = 2000;
  farMob.maxHp = 2000;
  farMob.x = worldRanged.biel.x + 5.2;
  farMob.z = worldRanged.biel.z;
  assert.equal(worldRanged.useBielSkill('chuvaDePedras', 1, 0, 2.35), true);
  const essenceAfterRanged = worldRanged.biel.taigaEssence ?? 0;
  assert.ok(
    essenceAfterMelee > essenceAfterRanged && essenceAfterRanged > 0,
    'Acertar inimigos corpo a corpo deve conceder mais essência do que à distância',
  );

  // Participar de eliminação concede essência adicional e atingir 100% transforma permanentemente
  world.biel.taigaEssence = 99.75;
  meleeMob.hp = 5;
  world.biel.attackCooldown = 0;
  assert.equal(world.performBasicAttack(1, 0), true);
  world.tick(0.05, 0, 0);
  assert.equal(world.biel.taigaEssence, 100);
  assert.equal(world.biel.taigaTigerForm, true, 'Ao atingir 100%, Taiga deve se transformar em tigresa sobrenatural');
  assert.ok(world.events.some((e) => e.type === 'TaigaTransformed'));
  assert.equal(
    getEffectiveHeroSkillMeta('taiga', 'bolaDeFogo', false, true).name,
    'Garras da Predadora',
  );

  // Morrer e renascer preserva a transformação permanente em Tigresa
  world.biel.hp = 0;
  world.tick(0.05, 0, 0);
  assert.equal(world.biel.taigaTigerForm, true, 'Transformação em tigresa deve permanecer após morrer e renascer');

  // Trocar de personagem reinicia o estado de transformação
  world.devTestMode = true;
  assert.equal(world.switchDevCharacter('biel'), true);
  assert.equal(world.biel.taigaTigerForm, false);
  assert.equal(world.biel.taigaEssence, 0);
});

test('Taiga Forma Humana (Paladina): Q Corte Incandescente (+reativar), W Bênção da Guardiã, E Investida Flamejante e R Julgamento Celestial', () => {
  const world = new RustMirroredGameWorld('taiga');
  world.biel.unlockedSkills = ['bolaDeFogo', 'estacaDeGelo', 'laminaDeAgua', 'chuvaDePedras'];
  world.biel.equippedSkills = ['bolaDeFogo', 'estacaDeGelo', 'laminaDeAgua', 'chuvaDePedras'];
  world.biel.x = 0;
  world.biel.z = 0;

  const innerMob = world.enemies.find((e) => e.zone === 1 && !e.isBoss)!;
  const outerMob = world.enemies.find((e) => e.zone === 1 && !e.isBoss && e.id !== innerMob.id)!;
  innerMob.hp = 2000;
  innerMob.maxHp = 2000;
  outerMob.hp = 2000;
  outerMob.maxHp = 2000;
  innerMob.x = 1.6; // dentro das duas lâminas
  innerMob.z = 0;
  outerMob.x = -3.4; // atingido apenas pelo corte externo
  outerMob.z = 0;

  // Q — Corte Incandescente + reativação oposta
  assert.equal(world.useBielSkill('bolaDeFogo', 1, 0, 2), true);
  const innerDmg = 2000 - innerMob.hp;
  const outerDmg = 2000 - outerMob.hp;
  assert.ok(innerDmg > outerDmg && outerDmg > 0, 'Acertar com as duas lâminas do Q deve causar dano adicional');
  assert.ok((innerMob.dotTimer ?? 0) > 0, 'Q deve aplicar queimadura');
  assert.ok((world.biel.taigaQRecastTimer ?? 0) > 0, 'Q deve liberar janela de reativação');
  assert.equal(world.useBielSkill('bolaDeFogo', -1, 0, 2), true, 'Reativar Q deve executar o segundo corte na direção oposta');
  assert.equal(world.biel.taigaQRecastTimer, 0);
  assert.ok((world.biel.bielSkillCooldowns!.bolaDeFogo ?? 0) > 0);

  // W — Bênção da Guardiã: escudo, resistência, acúmulo de energia divina e explosão ao reativar
  assert.equal(world.useBielSkill('estacaDeGelo', 1, 0, 1), true);
  assert.ok((world.biel.taigaGuardShield ?? 0) > 0);
  assert.ok((world.biel.taigaGuardTimer ?? 0) > 0);
  const hpBeforeProj = world.biel.hp;
  world.enemyProjectiles.push({
    id: 99101,
    kind: 'amethyst',
    x: world.biel.x + 0.3,
    y: 1.0,
    z: world.biel.z,
    vx: -5,
    vz: 0,
    radius: 0.9,
    damage: 35,
    ttl: 1,
    inSewer: false,
  });
  world.tick(0.05, 0, 0);
  assert.ok((world.biel.taigaGuardStoredEnergy ?? 0) > 0, 'Receber dano durante W acumula energia divina');
  assert.ok(world.biel.hp >= hpBeforeProj - 25, 'Escudo e resistência reduzem dano recebido');
  innerMob.x = world.biel.x + 2.0;
  innerMob.z = world.biel.z;
  const hpBeforeBlast = innerMob.hp;
  assert.equal(world.useBielSkill('estacaDeGelo', 1, 0, 1), true, 'Reativar W detona a Bênção da Guardiã');
  assert.ok(innerMob.hp < hpBeforeBlast, 'Explosão da Bênção da Guardiã causa dano ao redor');
  assert.ok(world.events.some((e) => e.type === 'TaigaGuardianBlast'));

  // E — Investida Flamejante: rastro de fogo + redução de recarga ao acertar inimigo
  world.biel.x = 0;
  world.biel.z = 0;
  innerMob.x = 2.5;
  innerMob.z = 0;
  assert.equal(world.useBielSkill('laminaDeAgua', 1, 0, 6), true);
  const fullECd = world.biel.bielSkillCooldowns!.laminaDeAgua;
  for (let i = 0; i < 8; i++) {
    world.tick(0.05, 0, 0);
  }
  assert.ok(world.taigaFireZones.length > 0, 'E deve deixar rastro de fogo no chão');
  assert.ok(world.biel.bielSkillCooldowns!.laminaDeAgua < fullECd * 0.75, 'Acertar inimigo no E deve reduzir recarga');

  // R — Julgamento Celestial: dano escalado por vida perdida + bônus central + lentidão
  const healthyMob = world.enemies.find((e) => e.zone === 1 && !e.isBoss && e.id !== innerMob.id && e.id !== outerMob.id)!;
  const woundedMob = outerMob;
  healthyMob.maxHp = 2000;
  healthyMob.hp = 2000;
  woundedMob.maxHp = 2000;
  woundedMob.hp = 400; // 80% de vida perdida
  healthyMob.x = world.biel.x + 2.35;
  healthyMob.z = world.biel.z;
  woundedMob.x = world.biel.x + 2.35;
  woundedMob.z = world.biel.z + 0.4;
  assert.equal(world.useBielSkill('chuvaDePedras', 1, 0, 2.35), true);
  const dmgHealthy = 2000 - healthyMob.hp;
  const dmgWounded = 400 - woundedMob.hp;
  assert.ok(dmgWounded > dmgHealthy, 'R deve causar mais dano em alvos com mais vida perdida');
  assert.ok((healthyMob.slowTimer ?? 0) > 0, 'R deve aplicar breve lentidão');
  assert.ok(world.events.some((e) => e.type === 'TaigaCelestialJudgement'));
});

test('Taiga Forma Tigresa (Predadora): Q Garras + Marca de Caça, W Rugido (preparo + atordoamento), E Salto sobre obstáculos baixos + reset e R Execução', () => {
  const world = new RustMirroredGameWorld('taiga');
  world.biel.taigaEssence = 100;
  world.biel.taigaTigerForm = true;
  world.biel.unlockedSkills = ['bolaDeFogo', 'estacaDeGelo', 'laminaDeAgua', 'chuvaDePedras'];
  world.biel.equippedSkills = ['bolaDeFogo', 'estacaDeGelo', 'laminaDeAgua', 'chuvaDePedras'];
  world.biel.x = 0;
  world.biel.z = 0;

  const mob = world.enemies.find((e) => e.zone === 1 && !e.isBoss)!;
  mob.maxHp = 3000;
  mob.hp = 3000;
  mob.x = world.biel.x + 1.8;
  mob.z = world.biel.z;

  // Q — Garras da Predadora: 2 cortes aplicam Marca de Caça; básico consome marca para dano extra e cura
  assert.equal(world.useBielSkill('bolaDeFogo', 1, 0, 2), true);
  for (let i = 0; i < 6; i++) {
    world.tick(0.05, 0, 0);
  }
  assert.ok((mob.taigaHuntMarkTimer ?? 0) > 0, 'Acertar os 2 cortes do Q em Tigresa deve aplicar Marca de Caça');

  world.biel.hp = world.biel.maxHp - 80;
  const hpBeforeMarkProc = world.biel.hp;
  world.biel.attackCooldown = 0;
  mob.x = world.biel.x + 1.6;
  mob.z = world.biel.z;
  assert.equal(world.performBasicAttack(1, 0), true);
  assert.equal(mob.taigaHuntMarkTimer ?? 0, 0, 'Ataque básico deve consumir Marca de Caça');
  assert.ok(world.biel.hp > hpBeforeMarkProc, 'Consumir Marca de Caça deve curar Taiga');
  assert.ok(world.events.some((e) => e.type === 'TaigaHuntMarkProc'));

  // W — Rugido da Divindade: tempo de preparação -> explosão mágica, atordoamento e Marca de Caça
  mob.x = world.biel.x + 2.4;
  mob.z = world.biel.z;
  const hpBeforeRoar = mob.hp;
  assert.equal(world.useBielSkill('estacaDeGelo', 1, 0, 1), true);
  assert.ok((world.biel.taigaRoarWindupTimer ?? 0) > 0, 'Rugido deve ter tempo de preparação');
  assert.equal(mob.hp, hpBeforeRoar, 'Dano do Rugido só aplica após o preparo');
  let roarBlastSeen = false;
  for (let i = 0; i < 12; i++) {
    world.tick(0.05, 0, 0);
    if (world.events.some((e) => e.type === 'TaigaRoarBlast')) {
      roarBlastSeen = true;
    }
  }
  assert.ok(mob.hp < hpBeforeRoar, 'Rugido deve causar dano em área ao detonar');
  assert.ok((mob.stunTimer ?? 0) > 0, 'Rugido deve atordoar inimigos atingidos');
  assert.ok((mob.taigaHuntMarkTimer ?? 0) > 0, 'Rugido deve aplicar Marca de Caça');
  assert.equal(roarBlastSeen, true, 'Deve emitir TaigaRoarBlast ao detonar o Rugido');

  // E — Salto do Caçador: pula sobre obstáculo baixo (Altar em -13, 10), bloqueia parede grande e reduz recarga ao eliminar
  const [landOverAltarX] = resolveTaigaLeapTrajectory(
    -17.0,
    10.0,
    -9.0,
    10.0,
    { inSewer: false, zone2Unlocked: true, zone3Unlocked: true, zone4Unlocked: true },
    (_px, _pz, lx, lz) => [lx, lz],
  );
  assert.ok(landOverAltarX > -10.0, 'Salto do Caçador deve atravessar obstáculos baixos como o Altar');
  const [landBlockedWallX] = resolveTaigaLeapTrajectory(
    18.0,
    0.0,
    26.0,
    0.0,
    { inSewer: false, zone2Unlocked: false, zone3Unlocked: false, zone4Unlocked: false },
    (_px, _pz, lx, lz) => [lx, lz],
  );
  assert.ok(landBlockedWallX <= 22.0, 'Salto do Caçador NÃO deve atravessar paredes grandes da arena');

  // Salto causando dano adicional em alvo marcado sem consumir a marca e refundando recarga ao abater
  world.biel.x = 0;
  world.biel.z = 0;
  mob.x = 4.0;
  mob.z = 0;
  mob.hp = 15;
  mob.taigaHuntMarkTimer = 5.0;
  assert.equal(world.useBielSkill('laminaDeAgua', 1, 0, 4.0), true);
  let leapImpactMarkedSeen = false;
  let leapResetSeen = false;
  for (let i = 0; i < 10; i++) {
    world.tick(0.05, 0, 0);
    if (world.events.some((e) => e.type === 'TaigaHunterLeapImpact' && e.hitMarked === true)) {
      leapImpactMarkedSeen = true;
    }
    if (world.events.some((e) => e.type === 'TaigaLeapReset')) {
      leapResetSeen = true;
    }
  }
  assert.ok(mob.hp <= 0, 'Aterrissagem do Salto deve abater o alvo com pouca vida');
  assert.equal(
    leapImpactMarkedSeen,
    true,
    'Salto em alvo marcado deve registrar bônus de marca sem exigi-la depois',
  );
  assert.equal(
    leapResetSeen,
    true,
    'Eliminar inimigo com Salto do Caçador deve reduzir drasticamente a recarga',
  );
  assert.ok((world.biel.bielSkillCooldowns!.laminaDeAgua ?? 99) < 4.0);

  // R — Execução do Predador: perseguição + impacto + garras + mordida final + recompensa de eliminação (cura + velocidade)
  world.biel.x = 0;
  world.biel.z = 0;
  const execMob = world.enemies.find((e) => e.zone === 1 && !e.isBoss && e.hp > 0)!;
  execMob.maxHp = 260;
  execMob.hp = 65;
  execMob.x = world.biel.x + 5.0;
  execMob.z = world.biel.z;
  world.biel.hp = world.biel.maxHp - 90;
  const hpBeforeExec = world.biel.hp;

  assert.equal(world.useBielSkill('chuvaDePedras', 1, 0, 5.0), true);
  let predatorStepSeen = false;
  for (let i = 0; i < 25; i++) {
    world.tick(0.05, 0, 0);
    if (world.events.some((e) => e.type === 'TaigaPredatorStep')) {
      predatorStepSeen = true;
    }
  }
  assert.ok(execMob.hp <= 0, 'Execução do Predador deve eliminar o alvo ferido');
  assert.ok(world.biel.hp > hpBeforeExec, 'Eliminar com R de Tigresa deve recuperar vida');
  assert.ok((world.biel.taigaPredatorHasteTimer ?? 0) > 0, 'Eliminar com R de Tigresa deve conceder aumento de velocidade');
  assert.equal(predatorStepSeen, true);
});

test('Tigre: física procedural da cauda (Spring Bone) reage a curvas, aceleração/parada, salto/pouso e configurações sem instabilidade', () => {
  const zeroPose = { baseX: 0, baseY: 0, midX: 0, midY: 0, tipX: 0, tipY: 0 };
  const state = createTigerTailPhysicsState();

  // Inicialização
  stepTigerTailPhysics(
    state,
    { dt: 0.016, elapsed: 0, yaw: 0, vx: 0, vz: 0, turnRate: 0, speedNorm: 0, verticalY: 0, isAirborne: false, basePose: zeroPose },
    DEFAULT_TIGER_TAIL_PHYSICS_CONFIG,
  );

  // Animação-base orgânica de Idle combinada à física (relaxado, atento, alerta)
  let minIdleBaseY = Infinity;
  let maxIdleBaseY = -Infinity;
  let minIdleTipY = Infinity;
  let maxIdleTipY = -Infinity;
  let minIdleTipX = Infinity;
  let maxIdleTipX = -Infinity;
  for (let i = 1; i <= 180; i++) {
    const t = i * 0.05;
    const basePose = solveTigerTailIdlePose(t, 0.1);
    const out = stepTigerTailPhysics(
      state,
      { dt: 0.05, elapsed: t, yaw: 0, vx: 0, vz: 0, turnRate: 0, speedNorm: 0, verticalY: 0, isAirborne: false, basePose },
      DEFAULT_TIGER_TAIL_PHYSICS_CONFIG,
    );
    minIdleBaseY = Math.min(minIdleBaseY, out.baseY);
    maxIdleBaseY = Math.max(maxIdleBaseY, out.baseY);
    minIdleTipY = Math.min(minIdleTipY, out.tipY);
    maxIdleTipY = Math.max(maxIdleTipY, out.tipY);
    minIdleTipX = Math.min(minIdleTipX, out.tipX);
    maxIdleTipX = Math.max(maxIdleTipX, out.tipX);
  }
  const baseSwingSpan = maxIdleBaseY - minIdleBaseY;
  const tipSwingSpan = maxIdleTipY - minIdleTipY;
  assert.ok(tipSwingSpan > 0.25, 'Ponta da cauda parada deve realizar movimentos orgânicos perceptíveis');
  assert.ok(tipSwingSpan > baseSwingSpan * 2.0, 'Ponta da cauda deve ter liberdade maior que a base');
  assert.ok(maxIdleTipX - minIdleTipX > 0.08, 'Cauda parada deve variar elevação e curvatura');

  // Variações comportamentais: Relaxado < Atento < Alerta em elevação da base
  const relaxedAvgBaseX =
    [0, 1, 2, 3, 4].reduce((s, k) => s + solveTigerTailIdlePose(k * 1.3, 0.0).baseX, 0) / 5;
  const attentiveAvgBaseX =
    [0, 1, 2, 3, 4].reduce((s, k) => s + solveTigerTailIdlePose(k * 1.3, 0.5).baseX, 0) / 5;
  const alertAvgBaseX =
    [0, 1, 2, 3, 4].reduce((s, k) => s + solveTigerTailIdlePose(k * 1.3, 1.0).baseX, 0) / 5;
  assert.ok(attentiveAvgBaseX > relaxedAvgBaseX, 'Idle atento deve manter cauda mais elevada que relaxado');
  assert.ok(alertAvgBaseX > attentiveAvgBaseX, 'Idle alerta deve elevar e firmar ainda mais a base da cauda');

  // Padrão não repetitivo: intervalos iguais não produzem exatamente o mesmo ângulo
  const pA = solveTigerTailIdlePose(2.4, 0.15);
  const pB = solveTigerTailIdlePose(2.4 + Math.PI * 2, 0.15);
  assert.ok(Math.abs(pA.tipY - pB.tipY) > 0.015, 'Movimento em Idle deve evitar repetição periódica rígida');

  // Curva rápida à esquerda (turnRate > 0) deve gerar atraso lateral físico progressivo até a ponta
  resetTigerTailPhysicsState(state);
  stepTigerTailPhysics(
    state,
    { dt: 0.016, elapsed: 0, yaw: 0, vx: 0, vz: 7.5, turnRate: 0, speedNorm: 1.0, verticalY: 0, isAirborne: false, basePose: zeroPose },
    DEFAULT_TIGER_TAIL_PHYSICS_CONFIG,
  );
  let turnAngles = zeroPose;
  for (let i = 1; i <= 15; i++) {
    turnAngles = stepTigerTailPhysics(
      state,
      { dt: 0.016, elapsed: i * 0.016, yaw: 0, vx: 0, vz: 7.5, turnRate: 0.9, speedNorm: 1.0, verticalY: 0, isAirborne: false, basePose: zeroPose },
      DEFAULT_TIGER_TAIL_PHYSICS_CONFIG,
    );
  }
  assert.ok(turnAngles.tipY > 0.15, 'Curva deve deslocar a ponta da cauda com atraso lateral');
  assert.ok(Math.abs(turnAngles.tipY) > Math.abs(turnAngles.baseY), 'Ponta da cauda deve responder com mais amplitude que a base');

  // Parada brusca: cauda continua se movimentando por inércia antes de estabilizar suavemente
  const atStop = stepTigerTailPhysics(
    state,
    { dt: 0.016, elapsed: 0.3, yaw: 0, vx: 0, vz: 0, turnRate: 0, speedNorm: 0, verticalY: 0, isAirborne: false, basePose: zeroPose },
    DEFAULT_TIGER_TAIL_PHYSICS_CONFIG,
  );
  assert.ok(Math.abs(atStop.tipY) > 0.05 || Math.abs(atStop.tipX) > 0.05, 'Ao parar, a cauda deve manter inércia residual');
  let settledAngles = zeroPose;
  for (let i = 0; i < 120; i++) {
    settledAngles = stepTigerTailPhysics(
      state,
      { dt: 0.016, elapsed: 0.3 + i * 0.016, yaw: 0, vx: 0, vz: 0, turnRate: 0, speedNorm: 0, verticalY: 0, isAirborne: false, basePose: zeroPose },
      DEFAULT_TIGER_TAIL_PHYSICS_CONFIG,
    );
  }
  assert.ok(Math.abs(settledAngles.tipY) < 0.12, 'Após parar, a cauda deve amortecer a curva e estabilizar no balanço sutil');
  assert.ok(Math.abs(state.yawVels[2]) < 0.25, 'Após parar, velocidade residual da cauda deve permanecer suave');

  // Salto, queda e aterrissagem + limites anatômicos (sem explosão ou auto-colisão)
  resetTigerTailPhysicsState(state);
  stepTigerTailPhysics(
    state,
    { dt: 0.016, elapsed: 0, yaw: 0, vx: 0, vz: 6, turnRate: 0, speedNorm: 0.8, verticalY: 0, isAirborne: false, basePose: zeroPose },
    DEFAULT_TIGER_TAIL_PHYSICS_CONFIG,
  );
  // Subida e queda
  for (let i = 1; i <= 10; i++) {
    stepTigerTailPhysics(
      state,
      { dt: 0.016, elapsed: i * 0.016, yaw: 0, vx: 0, vz: 6, turnRate: 0, speedNorm: 0.8, verticalY: 1.5 - i * 0.12, isAirborne: true, basePose: zeroPose },
      DEFAULT_TIGER_TAIL_PHYSICS_CONFIG,
    );
  }
  const landed = stepTigerTailPhysics(
    state,
    { dt: 0.016, elapsed: 0.2, yaw: 0, vx: 0, vz: 2, turnRate: 0, speedNorm: 0.3, verticalY: 0, isAirborne: false, basePose: zeroPose },
    { ...DEFAULT_TIGER_TAIL_PHYSICS_CONFIG, intensity: 1.8, stiffness: 80, gravity: 2.0 },
  );
  assert.ok(Number.isFinite(landed.baseX) && Number.isFinite(landed.tipX));
  assert.ok(landed.baseX + landed.midX + landed.tipX <= 1.26, 'Auto-colisão corporal deve limitar dobra excessiva para frente');
});

test('Sistema de Transformação (Exclusivo Teste Dev): visibilidade, troca em tempo real e isolamento do modo normal', () => {
  // Personagens com apenas 1 forma não exibem múltiplos estados
  assert.equal(getCharacterForms('biel').length, 1);
  assert.equal(getCharacterForms('francis').length, 1);
  assert.equal(getCharacterForms('taiga').length, 2);

  // Modo normal (solo) NUNCA permite trocar forma manualmente nem expõe devCharacterForms no HUD
  const soloTaiga = new RustMirroredGameWorld('taiga');
  assert.equal(soloTaiga.getHudSnapshot().devCharacterForms, undefined);
  assert.equal(soloTaiga.switchDevCharacterForm('tigre'), false);
  assert.equal(soloTaiga.biel.taigaTigerForm, false);

  // Teste Dev: personagem de 1 forma (biel) oculta a seção no HUD
  const devWorld = RustMirroredGameWorld.createDevTest('biel');
  assert.equal(devWorld.getHudSnapshot().devCharacterForms, undefined);
  assert.equal(devWorld.switchDevCharacterForm('tigre'), false);

  // Teste Dev com Taiga: exibe FORMA DO PERSONAGEM, alterna em tempo real preservando posição/rotação/progresso
  assert.equal(devWorld.switchDevCharacter('taiga'), true);
  devWorld.biel.x = 7.25;
  devWorld.biel.z = -4.5;
  devWorld.biel.yaw = 1.23;
  devWorld.totalKills = 9;
  const baseTaigaSpeedStatic = CHARACTERS.taiga.baseSpeed;

  const hudHuman = devWorld.getHudSnapshot();
  assert.equal(hudHuman.devCharacterForms?.length, 2);
  assert.equal(hudHuman.devCurrentFormId, 'humana');

  assert.equal(devWorld.switchDevCharacterForm('tigre'), true);
  const hudTiger = devWorld.getHudSnapshot();
  assert.equal(hudTiger.devCurrentFormId, 'tigre');
  assert.equal(devWorld.biel.taigaTigerForm, true);
  assert.equal(devWorld.biel.x, 7.25, 'Posição X deve ser preservada na troca de forma');
  assert.equal(devWorld.biel.z, -4.5, 'Posição Z deve ser preservada na troca de forma');
  assert.equal(devWorld.biel.yaw, 1.23, 'Rotação deve ser preservada na troca de forma');
  assert.equal(devWorld.totalKills, 9, 'Partida não deve reiniciar ao trocar forma');
  assert.ok(hudTiger.speed > hudHuman.speed, 'Forma de Tigre deve respeitar velocidade própria da forma');
  assert.equal(CHARACTERS.taiga.baseSpeed, baseTaigaSpeedStatic, 'Dados base do personagem não devem ser mutados');

  // Reverter para Forma Humana em tempo real
  assert.equal(devWorld.switchDevCharacterForm('humana'), true);
  assert.equal(devWorld.biel.taigaTigerForm, false);
  assert.equal(devWorld.getHudSnapshot().devCurrentFormId, 'humana');
});

test('Slime Física Gelatinosa: sanitização, coesão entre nós, Idle orgânico, salto/impacto, curva e parada brusca', () => {
  // 1) Sanitização dos 10 parâmetros globais e por região sem mutar padrões
  const clampedCfg = sanitizeSlimeSoftBodyConfig({
    global: {
      elasticity: 99,
      viscosity: -5,
      stiffness: 999,
      gravity: -2,
      surfaceTension: 50,
      recoverySpeed: 0,
      oscillationIntensity: 10,
      damping: 0.1,
      accelSensitivity: 88,
      impactIntensity: -3,
    },
    regions: {
      crown: { elasticity: 9, gravity: -1 } as typeof DEFAULT_SLIME_SOFT_BODY_CONFIG.regions.crown,
    } as typeof DEFAULT_SLIME_SOFT_BODY_CONFIG.regions,
  });
  assert.equal(clampedCfg.global.elasticity, 2.2);
  assert.equal(clampedCfg.global.viscosity, 0.1);
  assert.equal(clampedCfg.global.stiffness, 120);
  assert.equal(clampedCfg.global.gravity, 0);
  assert.equal(clampedCfg.global.surfaceTension, 2.2);
  assert.equal(clampedCfg.global.recoverySpeed, 0.2);
  assert.equal(clampedCfg.global.damping, 1.5);
  assert.equal(clampedCfg.regions.crown.elasticity, 2.2);
  assert.equal(clampedCfg.regions.crown.gravity, 0);
  assert.equal(DEFAULT_SLIME_SOFT_BODY_CONFIG.global.elasticity, 1.0);

  // 2) Idle orgânico contínuo: ondas ativas e variação de inchaço/reintegração nas saliências
  const state = createSlimeSoftBodyState();
  const cfg = createDefaultSlimeSoftBodyConfig();
  let minLobeSwell = Infinity;
  let maxLobeSwell = -Infinity;
  let maxCrownDisp = 0;

  for (let i = 0; i < 240; i++) {
    const f = stepSlimeSoftBodyPhysics(
      state,
      {
        dt: 1 / 60,
        elapsed: i / 60,
        worldX: 0,
        worldZ: 0,
        yaw: 0,
        verticalY: 0,
        isAirborne: false,
      },
      cfg,
    );
    assert.equal(f.nodes.length, SLIME_NODE_COUNT);
    minLobeSwell = Math.min(minLobeSwell, f.nodes[1][3]);
    maxLobeSwell = Math.max(maxLobeSwell, f.nodes[1][3]);
    maxCrownDisp = Math.max(maxCrownDisp, Math.hypot(f.nodes[0][0], f.nodes[0][2]));
    // Pontas basais nunca atravessam o chão
    for (let n = 5; n < SLIME_NODE_COUNT; n++) {
      assert.ok(
        SLIME_NODE_SPECS[n].restY + f.nodes[n][1] >= 0.0079,
        'Pontas basais não devem atravessar o piso',
      );
    }
  }
  assert.ok(
    maxLobeSwell > 0 && minLobeSwell < maxLobeSwell - 0.02,
    'Saliências em Idle devem alternar entre escorrimento/protuberância e reintegração',
  );
  assert.ok(maxCrownDisp > 0.005, 'Cúpula em Idle deve apresentar oscilação sutil contínua');

  // 3) Corrida rápida (+Z) e Mudança de direção (curva) geram cisalhamento inercial e acoplamento
  resetSlimeSoftBodyState(state);
  let z = 0;
  let yaw = 0;
  let runFrame = stepSlimeSoftBodyPhysics(
    state,
    { dt: 0.016, elapsed: 0, worldX: 0, worldZ: z, yaw, verticalY: 0 },
    cfg,
  );
  for (let i = 1; i <= 25; i++) {
    z += 0.055; // ~3.4 m/s (corrida)
    runFrame = stepSlimeSoftBodyPhysics(
      state,
      { dt: 0.016, elapsed: i * 0.016, worldX: 0, worldZ: z, yaw, verticalY: 0 },
      cfg,
    );
  }
  assert.ok(runFrame.shearZ < -0.02, 'Corrida para frente deve inclinar/atrasar o topo por inércia');

  // Curva acentuada para +yaw gera resposta lateral (shearX)
  let turnFrame = runFrame;
  for (let i = 26; i <= 40; i++) {
    yaw += 0.08;
    z += 0.05;
    turnFrame = stepSlimeSoftBodyPhysics(
      state,
      { dt: 0.016, elapsed: i * 0.016, worldX: 0, worldZ: z, yaw, verticalY: 0 },
      cfg,
    );
  }
  assert.ok(Math.abs(turnFrame.shearX) > 0.03, 'Mudança de direção deve gerar cisalhamento lateral por força centrífuga');

  // 4) Parada brusca: mantém oscilação residual antes de estabilizar
  const atStop = stepSlimeSoftBodyPhysics(
    state,
    { dt: 0.016, elapsed: 0.7, worldX: 0, worldZ: z, yaw, verticalY: 0 },
    cfg,
  );
  assert.ok(
    Math.abs(atStop.shearZ) > 0.01 || Math.abs(state.shearZVel) > 0.05,
    'Parada brusca deve manter oscilação gelatinosa residual por inércia',
  );

  // 5) Salto (alongamento vertical) + Aterrissagem (achatamento e alargamento preservando volume + recuperação)
  resetSlimeSoftBodyState(state);
  stepSlimeSoftBodyPhysics(
    state,
    { dt: 0.016, elapsed: 0, worldX: 0, worldZ: 0, yaw: 0, verticalY: 0, isAirborne: false },
    cfg,
  );
  let jumpFrame = stepSlimeSoftBodyPhysics(
    state,
    { dt: 0.016, elapsed: 0.016, worldX: 0, worldZ: 0, yaw: 0, verticalY: 0.15, isAirborne: true },
    cfg,
  );
  for (let i = 2; i <= 8; i++) {
    jumpFrame = stepSlimeSoftBodyPhysics(
      state,
      { dt: 0.016, elapsed: i * 0.016, worldX: 0, worldZ: 0, yaw: 0, verticalY: i * 0.08, isAirborne: true },
      cfg,
    );
  }
  assert.ok(jumpFrame.squashY > 1.03 && jumpFrame.squashXZ < 0.99, 'Subida no salto deve esticar verticalmente e afinar lateralmente');
  assert.ok(jumpFrame.baseSpread < -0.15, 'Subida no salto deve encolher a parte de baixo');

  // Descida rápida até impacto no solo: parte de baixo começa a expandir ao cair
  let fallFrame = jumpFrame;
  for (let i = 9; i <= 14; i++) {
    fallFrame = stepSlimeSoftBodyPhysics(
      state,
      { dt: 0.016, elapsed: i * 0.016, worldX: 0, worldZ: 0, yaw: 0, verticalY: Math.max(0.05, 0.64 - (i - 8) * 0.11), isAirborne: true },
      cfg,
    );
  }
  assert.ok(fallFrame.baseSpread > jumpFrame.baseSpread, 'Ao cair, a parte de baixo deve começar a expandir em relação à subida');
  let landFrame = stepSlimeSoftBodyPhysics(
    state,
    { dt: 0.016, elapsed: 0.25, worldX: 0, worldZ: 0, yaw: 0, verticalY: 0, isAirborne: false, externalImpact: 1.2 },
    cfg,
  );
  for (let i = 1; i <= 4; i++) {
    landFrame = stepSlimeSoftBodyPhysics(
      state,
      { dt: 0.016, elapsed: 0.25 + i * 0.016, worldX: 0, worldZ: 0, yaw: 0, verticalY: 0, isAirborne: false },
      cfg,
    );
  }
  assert.ok(landFrame.squashY < 0.92 && landFrame.squashXZ > 1.02, 'Impacto ao atingir o chão deve comprimir e alargar a massa');
  assert.ok(
    landFrame.baseSpread > 0.03 && landFrame.baseSpread <= 0.18 && landFrame.squashXZ <= 1.1,
    'Expansão ao cair/pousar deve ser natural e sem splash exagerado',
  );

  // 6) Derretimento na morte
  let meltFrame = landFrame;
  for (let i = 0; i < 40; i++) {
    meltFrame = stepSlimeSoftBodyPhysics(
      state,
      { dt: 0.016, elapsed: 0.5 + i * 0.016, worldX: 0, worldZ: 0, yaw: 0, verticalY: 0, deathMelt: 1 },
      cfg,
    );
  }
  assert.ok(
    meltFrame.squashY < 0.35 && meltFrame.baseSpread > 0.1 && meltFrame.baseSpread <= 0.2,
    'Derretimento na morte deve achatar e espalhar o slime como poça proporcional',
  );

  // 7) GLSL compartilhado para cor e contorno (ProPixelizer) orienta normais para fora em malhas double-sided
  assert.ok(
    SLIME_SOFT_BODY_GLSL_COMMON.includes('vec3 deformSlimeSoftBodyVertex(vec3 p, vec3 nrm)'),
    'GLSL compartilhado deve exportar deformSlimeSoftBodyVertex',
  );
  assert.ok(
    SLIME_SOFT_BODY_GLSL_COMMON.includes('naturalBaseTuck'),
    'GLSL deve compensar a base naturalmente larga do modelo 3D',
  );
  assert.ok(
    SLIME_SOFT_BODY_GLSL_COMMON.includes('vec3 safeNrm = dot(nrm, outDir) < 0.0 ? -nrm : nrm;'),
    'Deformação deve forçar normal para fora evitando rasgos em triângulos double-sided',
  );
  assert.ok(
    SLIME_SOFT_BODY_GLSL_COMMON.includes('pow(max(h, 0.0001), 1.15)'),
    'Expoente da curvatura de cisalhamento deve evitar pow(0.0, ...)',
  );

  // 8) Ciclos aprimorados de movimento (antecipação -> salto com inclinação -> pouso) e ataque (preparo -> bote -> impacto -> retorno)
  const moveCoil = evaluateSlimeMoveCycle(0.12, 1.0);
  const moveAir = evaluateSlimeMoveCycle(0.5, 1.0);
  const moveLand = evaluateSlimeMoveCycle(0.86, 1.0);
  assert.ok(
    moveCoil.prepCompression > 0.3 && moveCoil.hopY === 0 && moveCoil.pitchX < 0,
    'Movimento deve iniciar com compressão preparatória e leve recuo antes de saltar',
  );
  assert.ok(
    moveAir.isAirborne && moveAir.hopY > 0.25 && moveAir.pitchX > 0.05 && moveAir.strideZOffset > 0.05,
    'Fase aérea do movimento deve elevar, inclinar para frente e projetar avanço',
  );
  assert.ok(
    !moveLand.isAirborne && moveLand.shouldTriggerLandingImpact,
    'Fase final do movimento deve sinalizar aterrissagem viscosa',
  );

  const atkWindup = evaluateSlimeAttackCycle(0.16);
  const atkLunge = evaluateSlimeAttackCycle(0.43);
  const atkImpact = evaluateSlimeAttackCycle(0.65);
  const atkRecover = evaluateSlimeAttackCycle(0.88);
  assert.equal(atkWindup.phase, 'windup');
  assert.ok(atkWindup.lungeZ < -0.1 && atkWindup.prepCompression > 0.5 && atkWindup.pitchX < -0.1);
  assert.equal(atkLunge.phase, 'lunge');
  assert.ok(atkLunge.isAirborne && atkLunge.lungeZ > 0.2 && atkLunge.pitchX > 0.05);
  assert.equal(atkImpact.phase, 'impact');
  assert.ok(atkImpact.shouldTriggerImpact && !atkImpact.isAirborne);
  assert.equal(atkRecover.phase, 'recover');
  assert.ok(atkRecover.lungeZ >= 0 && atkRecover.lungeZ < atkImpact.lungeZ);

  // Integração no soft-body: preparo comprime verticalmente e bote projeta cisalhamento frontal
  resetSlimeSoftBodyState(state);
  stepSlimeSoftBodyPhysics(
    state,
    { dt: 0.016, elapsed: 0, worldX: 0, worldZ: 0, yaw: 0, verticalY: 0 },
    cfg,
  );
  let windupSoft = landFrame;
  for (let i = 1; i <= 8; i++) {
    const pose = evaluateSlimeAttackCycle((i / 8) * 0.26);
    windupSoft = stepSlimeSoftBodyPhysics(
      state,
      {
        dt: 0.016,
        elapsed: i * 0.016,
        worldX: 0,
        worldZ: pose.lungeZ,
        yaw: 0,
        verticalY: pose.hopY,
        isAirborne: pose.isAirborne,
        prepCompression: pose.prepCompression,
        attackPhase: pose.phase,
        attackProgress: pose.phaseProgress,
      },
      cfg,
    );
  }
  assert.ok(windupSoft.squashY < 0.92, 'Preparação do bote deve comprimir o corpo do slime');

  let lungeSoft = windupSoft;
  for (let i = 9; i <= 18; i++) {
    const pose = evaluateSlimeAttackCycle(0.28 + ((i - 8) / 10) * 0.28);
    lungeSoft = stepSlimeSoftBodyPhysics(
      state,
      {
        dt: 0.016,
        elapsed: i * 0.016,
        worldX: 0,
        worldZ: pose.lungeZ,
        yaw: 0,
        verticalY: pose.hopY,
        isAirborne: pose.isAirborne,
        prepCompression: pose.prepCompression,
        attackPhase: pose.phase,
        attackProgress: pose.phaseProgress,
      },
      cfg,
    );
  }
  assert.ok(
    lungeSoft.squashY > windupSoft.squashY && lungeSoft.shearZ > 0.03,
    'Disparo do bote deve esticar o corpo e projetar o topo para a frente',
  );
});
