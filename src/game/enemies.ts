import { DropKind, EnemyKind, ZoneId } from './types';

export interface EnemyCatalogEntry {
  kind: EnemyKind;
  name: string;
  zone: ZoneId;
  zoneLabel: string;
  tierLabel: 'Comum' | 'Elite' | 'Chefe';
  isBoss: boolean;
  hp: number;
  damage: number;
  speed: number;
  dropKind: DropKind;
  dropSummary: string;
  accentHex: string;
  description: string;
  behaviorTip: string;
}

export const ENEMY_CATALOG: EnemyCatalogEntry[] = [
  {
    kind: 'SlimeMusgo',
    name: 'Slime de Musgo',
    zone: 1,
    zoneLabel: 'Parte 1 · Clareira',
    tierLabel: 'Comum',
    isBoss: false,
    hp: 75,
    damage: 9,
    speed: 2.3,
    dropKind: 'EssenciaVerde',
    dropSummary: 'Essência Verde (5 Ouro)',
    accentHex: '#34d399',
    description:
      'Criatura gelatinosa formada pela seiva mágica da clareira. Carrega um núcleo cristalino verde e um broto vivo no topo.',
    behaviorTip:
      'Ágil em curtas distâncias, ideal para farm inicial perto da borda segura do Altar.',
  },
  {
    kind: 'GolemBroto',
    name: 'Golem Broto',
    zone: 1,
    zoneLabel: 'Parte 1 · Clareira',
    tierLabel: 'Elite',
    isBoss: false,
    hp: 155,
    damage: 15,
    speed: 1.75,
    dropKind: 'LascaQuartzo',
    dropSummary: 'Lasca de Quartzo (10 Ouro)',
    accentHex: '#fbbf24',
    description:
      'Construto de rochas antigas ligadas por musgo espesso e cristais de quartzo âmbar que energizam seu visor.',
    behaviorTip:
      'Mais lento que o Slime, porém resistente e com impacto corpo a corpo pesado.',
  },
  {
    kind: 'TitaClareira',
    name: 'Titã da Clareira',
    zone: 1,
    zoneLabel: 'Parte 1 · Clareira',
    tierLabel: 'Chefe',
    isBoss: true,
    hp: 680,
    damage: 22,
    speed: 2.05,
    dropKind: 'LascaQuartzo',
    dropSummary: '4 a 5 Lascas de Quartzo (40–50 Ouro)',
    accentHex: '#f59e0b',
    description:
      'Guardião colossal da floresta coroado por galhos ancestrais e um núcleo solar dourado. Bloqueia o avanço rumo às Ruínas.',
    behaviorTip:
      'Derrote-o e pague 160 de ouro na barreira da ponte (ou no Altar) para liberar a Parte 2.',
  },
  {
    kind: 'EspectroAmetista',
    name: 'Espectro de Ametista',
    zone: 2,
    zoneLabel: 'Parte 2 · Ruínas',
    tierLabel: 'Comum',
    isBoss: false,
    hp: 320,
    damage: 22,
    speed: 3.1,
    dropKind: 'CristalEtereo',
    dropSummary: 'Cristal Etéreo (22 Ouro)',
    accentHex: '#c084fc',
    description:
      'Espírito arcano que flutua sobre as ruínas sombrias envolto em um manto etéreo e um anel orbital de fragmentos de ametista.',
    behaviorTip:
      'O inimigo comum mais veloz do jogo. Mantenha distância ou use cadência alta ao enfrentá-lo.',
  },
  {
    kind: 'GuardiaoObsidiana',
    name: 'Guardião de Obsidiana',
    zone: 2,
    zoneLabel: 'Parte 2 · Ruínas',
    tierLabel: 'Elite',
    isBoss: false,
    hp: 580,
    damage: 34,
    speed: 2.0,
    dropKind: 'NucleoArcano',
    dropSummary: 'Núcleo Arcano (45 Ouro)',
    accentHex: '#fb7185',
    description:
      'Sentinela blindada com placas de obsidiana polida, lâmina rúnica e escudo carmesim forjados nas profundezas das ruínas.',
    behaviorTip:
      'Alta vida e dano elevado. Excelente fonte de Núcleos Arcanos para melhorias avançadas.',
  },
  {
    kind: 'SenhorObsidiana',
    name: 'Senhor de Obsidiana',
    zone: 2,
    zoneLabel: 'Parte 2 · Ruínas',
    tierLabel: 'Chefe',
    isBoss: true,
    hp: 1650,
    damage: 42,
    speed: 2.35,
    dropKind: 'NucleoArcano',
    dropSummary: '4 Núcleos Arcanos (180 Ouro)',
    accentHex: '#e11d48',
    description:
      'Soberano supremo das Ruínas. Veste armadura real de obsidiana, manto escuro, auréola de ametista e empunha uma grande espada abissal.',
    behaviorTip:
      'Chefe final da Parte 2. Aprimore ataque, vitalidade e agilidade antes de desafiá-lo no norte das Ruínas.',
  },
  {
    kind: 'AranhaAbissal',
    name: 'Aranha Abissal',
    zone: 3,
    zoneLabel: 'Parte 3 · Cidadela Abissal',
    tierLabel: 'Comum',
    isBoss: false,
    hp: 450,
    damage: 27,
    speed: 3.55,
    dropKind: 'CristalEtereo',
    dropSummary: 'Cristal Etéreo (22 Ouro)',
    accentHex: '#f43f5e',
    description:
      'Predadora veloz de obsidiana com seis patas articuladas, quelíceras afiadas e abdômen bioluminescente pulsante.',
    behaviorTip:
      'Persegue em alta velocidade pela Cidadela Abissal. Mantenha mobilidade elevada para evitar suas investidas.',
  },
  {
    kind: 'SentinelaRunica',
    name: 'Sentinela Rúnica',
    zone: 3,
    zoneLabel: 'Parte 3 · Cidadela Abissal',
    tierLabel: 'Comum',
    isBoss: false,
    hp: 640,
    damage: 36,
    speed: 2.65,
    dropKind: 'CristalEtereo',
    dropSummary: 'Cristal Etéreo (22 Ouro)',
    accentHex: '#38bdf8',
    description:
      'Monólito arcano flutuante cercado por anéis rúnicos giratórios e lâminas orbitais que protegem o núcleo abissal.',
    behaviorTip:
      'Descarrega pulsos arcanos de médio alcance ao fechar distância. Ataque entre os giros de suas lâminas.',
  },
  {
    kind: 'ColossoCarmesim',
    name: 'Colosso Carmesim',
    zone: 3,
    zoneLabel: 'Parte 3 · Cidadela Abissal',
    tierLabel: 'Elite',
    isBoss: false,
    hp: 1120,
    damage: 50,
    speed: 1.95,
    dropKind: 'NucleoArcano',
    dropSummary: 'Núcleo Arcano (45 Ouro)',
    accentHex: '#fb923c',
    description:
      'Gigante forjado em basalto e magma abissal, armado com chifres curvados, fornalha peitoral e um machado flamejante.',
    behaviorTip:
      'Muito resistente e com golpes pesados em área. Excelente fonte de Núcleos Arcanos na Parte 3.',
  },
  {
    kind: 'MonarcaAbissal',
    name: 'Monarca Abissal',
    zone: 3,
    zoneLabel: 'Parte 3 · Cidadela Abissal',
    tierLabel: 'Chefe',
    isBoss: true,
    hp: 3200,
    damage: 64,
    speed: 2.55,
    dropKind: 'NucleoArcano',
    dropSummary: '5 Núcleos Arcanos (225 Ouro)',
    accentHex: '#f43f5e',
    description:
      'Imperador alado da Cidadela Abissal. Ergue asas de cristal carmesim, coroa dupla e empunha uma foice abissal monumental.',
    behaviorTip:
      'Chefe supremo da Parte 3. Recomenda-se evolução avançada de dano, cadência e vitalidade antes de enfrentá-lo.',
  },
];
