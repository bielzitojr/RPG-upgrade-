import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BIEL_PASSIVE_META,
  BIEL_SKILL_ORDER,
  getHeroSkillMeta,
} from './bielSkills';
import { CHARACTERS } from './characters';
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



