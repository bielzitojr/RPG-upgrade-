import type { BielSkillCooldowns, BielSkillId, CharacterId } from './types.ts';

export interface BielSkillMeta {
  id: BielSkillId;
  hotkey: string;
  name: string;
  shortName: string;
  cooldown: number;
  cost: number;
  description: string;
  accentColor: string;
}

export const MAX_EQUIPPED_SKILLS = 4;

export const BIEL_SKILL_ORDER: BielSkillId[] = [
  'bolaDeFogo',
  'estacaDeGelo',
  'laminaDeAgua',
  'chuvaDePedras',
];

export const BIEL_SKILL_META: Record<BielSkillId, BielSkillMeta> = {
  bolaDeFogo: {
    id: 'bolaDeFogo',
    hotkey: '1',
    name: 'Bola de Fogo',
    shortName: 'Fogo',
    cooldown: 4.5,
    cost: 120,
    description:
      'Lança uma esfera flamejante que explode em área ao atingir um alvo e aplica queimadura contínua.',
    accentColor: '#f97316',
  },
  estacaDeGelo: {
    id: 'estacaDeGelo',
    hotkey: '2',
    name: 'Estaca de Gelo',
    shortName: 'Gelo',
    cooldown: 5.5,
    cost: 180,
    description:
      'Dispara uma lança glacial veloz que perfura vários inimigos e reduz a velocidade deles.',
    accentColor: '#38bdf8',
  },
  laminaDeAgua: {
    id: 'laminaDeAgua',
    hotkey: '3',
    name: 'Lâmina de Água',
    shortName: 'Água',
    cooldown: 5.0,
    cost: 220,
    description:
      'Projeta uma onda cortante em arco largo que atravessa e empurra os inimigos para trás.',
    accentColor: '#2dd4bf',
  },
  chuvaDePedras: {
    id: 'chuvaDePedras',
    hotkey: '4',
    name: 'Chuva de Pedras',
    shortName: 'Pedras',
    cooldown: 8.0,
    cost: 320,
    description:
      'Invoca múltiplos impactos de rochas sobre a área alvo, causando dano pesado em ondas.',
    accentColor: '#f59e0b',
  },
};

export interface BielPassiveCorrelationMeta {
  id: 'jardim_impossivel' | 'paradoxo_espacial' | 'floracao_prematura' | 'tese_completa';
  combo: string;
  name: string;
  description: string;
  accentColor: string;
}

export interface BielPassiveMeta {
  name: string;
  badge: string;
  summary: string;
  annotations: Array<{
    key: 'semente' | 'coordenada' | 'instante';
    name: string;
    source: string;
    aspect: string;
    accentColor: string;
  }>;
  correlations: BielPassiveCorrelationMeta[];
}

export const BIEL_PASSIVE_META: BielPassiveMeta = {
  name: 'Margens da Realidade',
  badge: 'Passiva · Sempre Ativa',
  summary:
    'Cada habilidade básica aplica uma anotação de 6s que coexiste com as outras. Atingir novamente um inimigo com 2 ou mais anotações dispara uma Correlação e consome as marcas.',
  annotations: [
    {
      key: 'semente',
      name: 'Semente',
      source: 'Q · Herbário de Bolso',
      aspect: 'Natureza',
      accentColor: '#10b981',
    },
    {
      key: 'coordenada',
      name: 'Coordenada',
      source: 'W · Dois Pontos no Espaço',
      aspect: 'Espaço',
      accentColor: '#38bdf8',
    },
    {
      key: 'instante',
      name: 'Instante',
      source: 'E · Nota Sobre o Instante',
      aspect: 'Tempo',
      accentColor: '#f59e0b',
    },
  ],
  correlations: [
    {
      id: 'jardim_impossivel',
      combo: 'Semente + Coordenada',
      name: 'Jardim Impossível',
      description: 'Raízes surgem sob o inimigo, causando dano e enraizando brevemente.',
      accentColor: '#34d399',
    },
    {
      id: 'paradoxo_espacial',
      combo: 'Coordenada + Instante',
      name: 'Paradoxo Espacial',
      description:
        'Transporta o inimigo para a posição correspondente ao portal que aplicou Coordenada.',
      accentColor: '#818cf8',
    },
    {
      id: 'floracao_prematura',
      combo: 'Semente + Instante',
      name: 'Floração Prematura',
      description: 'Explosão vegetal que causa dano adicional e lentidão.',
      accentColor: '#a3e635',
    },
    {
      id: 'tese_completa',
      combo: 'As três anotações',
      name: 'Tese Completa',
      description: 'Ruptura da realidade que causa dano elevado e suspende o inimigo.',
      accentColor: '#c084fc',
    },
  ],
};

export const BIEL_UNIQUE_SKILLS: Record<BielSkillId, BielSkillMeta> = {
  bolaDeFogo: {
    id: 'bolaDeFogo',
    hotkey: '1 · Q',
    name: 'Herbário de Bolso',
    shortName: 'Q · Semente',
    cooldown: 7.5,
    cost: 60,
    description:
      'Lança uma semente mágica que atravessa tropas e para em chefes ou no alcance máximo, germinando raízes e aplicando Semente. Reative Q para antecipar na direção do cursor; atravessar portais W acelera e amplia a área.',
    accentColor: '#10b981',
  },
  estacaDeGelo: {
    id: 'estacaDeGelo',
    hotkey: '2 · W',
    name: 'Dois Pontos no Espaço',
    shortName: 'W · Portais',
    cooldown: 11.0,
    cost: 90,
    description:
      '1º uso posiciona o Portal A e o 2º posiciona o Portal B conectados. Aliados atravessam livremente; inimigos sofrem lentidão e recebem Coordenada. Suas magias Q e E interagem com os portais.',
    accentColor: '#38bdf8',
  },
  laminaDeAgua: {
    id: 'laminaDeAgua',
    hotkey: '3 · E',
    name: 'Nota Sobre o Instante',
    shortName: 'E · Instante',
    cooldown: 12.5,
    cost: 115,
    description:
      'Desenha um símbolo dourado que aplica Instante e registra a posição dos alvos atingidos. Após o tempo (ou ao reativar E), eles retornam apenas às posições registradas, sem restaurar vida ou recursos.',
    accentColor: '#f59e0b',
  },
  chuvaDePedras: {
    id: 'chuvaDePedras',
    hotkey: '4 · R',
    name: 'Axioma da Realidade',
    shortName: 'R · Axioma',
    cooldown: 18.0,
    cost: 150,
    description:
      'Suspende o grimório e expande um círculo geométrico por 2,5s enquanto Q, W e E preparam anotações. Ao detonar, analisa 0, 1, 2 ou 3 anotações (ativando Tese Completa potencializada) e ecoa em portais conectados.',
    accentColor: '#a855f7',
  },
};

export const HERO_SKILL_META: Record<
  CharacterId,
  Record<BielSkillId, BielSkillMeta>
> = {
  biel: BIEL_UNIQUE_SKILLS,
  ariana: {
    bolaDeFogo: {
      id: 'bolaDeFogo',
      hotkey: '1',
      name: 'Estrela Onírica',
      shortName: 'Estrela',
      cooldown: 4.5,
      cost: 120,
      description:
        'Lança um orbe estelar de longo alcance que detona em poeira cósmica e aplica dano contínuo.',
      accentColor: '#e879f9',
    },
    estacaDeGelo: {
      id: 'estacaDeGelo',
      hotkey: '2',
      name: 'Raio Lunar',
      shortName: 'Lunar',
      cooldown: 5.2,
      cost: 180,
      description:
        'Dispara um feixe lunar veloz que perfura múltiplos inimigos e os retarda em sono lúcido.',
      accentColor: '#a78bfa',
    },
    laminaDeAgua: {
      id: 'laminaDeAgua',
      hotkey: '3',
      name: 'Onda de Devaneio',
      shortName: 'Devaneio',
      cooldown: 5.0,
      cost: 220,
      description:
        'Projeta um véu onírico amplo que atravessa e afasta inimigos com amplo alcance.',
      accentColor: '#f472b6',
    },
    chuvaDePedras: {
      id: 'chuvaDePedras',
      hotkey: '4',
      name: 'Chuva de Meteoros',
      shortName: 'Meteoros',
      cooldown: 7.8,
      cost: 320,
      description:
        'Invoca meteoros astrais em ondas sobre a área alvo, causando pesado dano mágico.',
      accentColor: '#c084fc',
    },
  },
  ely: {
    bolaDeFogo: {
      id: 'bolaDeFogo',
      hotkey: '1',
      name: 'Orbe Carmesim',
      shortName: 'Carmesim',
      cooldown: 4.4,
      cost: 120,
      description:
        'Dispara uma esfera de sangue que explode em área, causa sangramento e drena vida.',
      accentColor: '#f43f5e',
    },
    estacaDeGelo: {
      id: 'estacaDeGelo',
      hotkey: '2',
      name: 'Garra Sombria',
      shortName: 'Garra',
      cooldown: 5.0,
      cost: 180,
      description:
        'Lança uma onda cortante sombria que perfura vários alvos, reduzindo velocidade e drenando HP.',
      accentColor: '#fb7185',
    },
    laminaDeAgua: {
      id: 'laminaDeAgua',
      hotkey: '3',
      name: 'Corte Sanguíneo',
      shortName: 'Corte',
      cooldown: 4.8,
      cost: 220,
      description:
        'Varre os inimigos à frente com uma lâmina vampírica que empurra e restaura vida por acerto.',
      accentColor: '#e11d48',
    },
    chuvaDePedras: {
      id: 'chuvaDePedras',
      hotkey: '4',
      name: 'Tempestade Noturna',
      shortName: 'Noturna',
      cooldown: 7.5,
      cost: 320,
      description:
        'Convoca impactos noturnos em ondas na área alvo, drenando vitalidade dos atingidos.',
      accentColor: '#be123c',
    },
  },
  martins: {
    bolaDeFogo: {
      id: 'bolaDeFogo',
      hotkey: '1 · Q',
      name: 'Sequência de Capoeira',
      shortName: 'Q · Capoeira',
      cooldown: 6.0,
      cost: 60,
      description:
        'Executa soco direto rápido, cotovelada giratória (+dano) e chute circular em área com leve empurrão. Reative Q para acelerar os golpes seguintes; acertar os 3 no mesmo inimigo concede +1 Cadência.',
      accentColor: '#f59e0b',
    },
    estacaDeGelo: {
      id: 'estacaDeGelo',
      hotkey: '2 · W',
      name: 'Guarda de Ferro',
      shortName: 'W · Guarda',
      cooldown: 8.5,
      cost: 90,
      description:
        'Cruza os braços reduzindo dano frontal e bloqueando parcialmente ataques e projéteis vindos da frente (costas expostas). Ao bloquear, reative W para contra-atacar com cotovelada e soco no abdômen (+2 Cadência).',
      accentColor: '#eab308',
    },
    laminaDeAgua: {
      id: 'laminaDeAgua',
      hotkey: '3 · E',
      name: 'Passo Entre Mundos',
      shortName: 'E · Passo',
      cooldown: 10.0,
      cost: 120,
      description:
        'Toca o chão e teletransporta em clarão branco e dourado até a posição escolhida, liberando onda de energia leve. Ganha alcance no próximo ataque perto de inimigos e preserva 5 cargas de Cadência.',
      accentColor: '#fde047',
    },
    chuvaDePedras: {
      id: 'chuvaDePedras',
      hotkey: '4 · R',
      name: 'Roda de Combate',
      shortName: 'R · Roda',
      cooldown: 18.0,
      cost: 180,
      description:
        'Abre uma roda afro-brasileira no chão e desfere socos, cotoveladas, joelhadas e chutes direcionáveis pelo cursor, encerrando em chute descendente com onda de choque (maior com 5 cargas). Interrompível por controle.',
      accentColor: '#f97316',
    },
  },
  francis: {
    bolaDeFogo: {
      id: 'bolaDeFogo',
      hotkey: '1 · Q',
      name: 'Impacto Sísmico',
      shortName: 'Q · Sísmico',
      cooldown: 5.5,
      cost: 60,
      description:
        'Ergue o martelo e golpeia o chão em cone frontal, causando lentidão (dano bônus no centro). Gera Fragmentos de Granito ao acertar inimigos.',
      accentColor: '#f59e0b',
    },
    estacaDeGelo: {
      id: 'estacaDeGelo',
      hotkey: '2 · W',
      name: 'Pele da Montanha',
      shortName: 'W · Montanha',
      cooldown: 8.5,
      cost: 90,
      description:
        'Bate o martelo no peito, recebendo escudo, resistências física/mágica e proteção contra lentidão. Ao quebrar ou expirar, explode fragmentos ao redor.',
      accentColor: '#d97706',
    },
    laminaDeAgua: {
      id: 'laminaDeAgua',
      hotkey: '3 · E',
      name: 'Investida Tectônica',
      shortName: 'E · Tectônica',
      cooldown: 7.0,
      cost: 120,
      description:
        'Avança em linha reta empurrando inimigos. Para com golpe pesado ao atingir chefes ou explode pedras ao colidir com paredes.',
      accentColor: '#ea580c',
    },
    chuvaDePedras: {
      id: 'chuvaDePedras',
      hotkey: '4 · R',
      name: 'Despertar do Colosso',
      shortName: 'R · Colosso',
      cooldown: 18.0,
      cost: 180,
      description:
        'Finca o martelo no chão e controla um Colosso de pedra remotamente. Transfere vida bônus e resistências para o Colosso (Q/W/E próprios), mas deixa Francis imóvel e vulnerável.',
      accentColor: '#fbbf24',
    },
  },
  anchie: {
    bolaDeFogo: {
      id: 'bolaDeFogo',
      hotkey: '1',
      name: 'Disparo Estelar',
      shortName: 'Estelar',
      cooldown: 4.3,
      cost: 120,
      description:
        'Lança uma flecha astral concentrada que explode em área e queima os inimigos atingidos.',
      accentColor: '#2dd4bf',
    },
    estacaDeGelo: {
      id: 'estacaDeGelo',
      hotkey: '2',
      name: 'Seta Glacial',
      shortName: 'Seta',
      cooldown: 5.0,
      cost: 180,
      description:
        'Dispara um projétil perfurante veloz que atravessa alvos em linha e os desacelera.',
      accentColor: '#38bdf8',
    },
    laminaDeAgua: {
      id: 'laminaDeAgua',
      hotkey: '3',
      name: 'Rajada Etérea',
      shortName: 'Etérea',
      cooldown: 4.8,
      cost: 220,
      description:
        'Projeta um leque cortante amplo que empurra inimigos próximos para manter distância.',
      accentColor: '#5eead4',
    },
    chuvaDePedras: {
      id: 'chuvaDePedras',
      hotkey: '4',
      name: 'Saraivada Astral',
      shortName: 'Saraivada',
      cooldown: 7.6,
      cost: 320,
      description:
        'Convoca impactos celestes em ondas sobre a área alvo, causando dano contínuo em área.',
      accentColor: '#14b8a6',
    },
  },
  baldur: {
    bolaDeFogo: {
      id: 'bolaDeFogo',
      hotkey: '1',
      name: 'Impacto Rubro',
      shortName: 'Impacto',
      cooldown: 4.7,
      cost: 120,
      description:
        'Arremessa uma carga blindada incandescente que detona em área e incendeia inimigos.',
      accentColor: '#f97316',
    },
    estacaDeGelo: {
      id: 'estacaDeGelo',
      hotkey: '2',
      name: 'Ariete Glacial',
      shortName: 'Ariete',
      cooldown: 5.4,
      cost: 180,
      description:
        'Dispara uma lança pesada de gelo que atravessa múltiplos inimigos e reduz seu avanço.',
      accentColor: '#60a5fa',
    },
    laminaDeAgua: {
      id: 'laminaDeAgua',
      hotkey: '3',
      name: 'Muralha de Choque',
      shortName: 'Muralha',
      cooldown: 5.1,
      cost: 220,
      description:
        'Libera uma frente de pressão ampla que varre e repele inimigos à sua frente.',
      accentColor: '#3b82f6',
    },
    chuvaDePedras: {
      id: 'chuvaDePedras',
      hotkey: '4',
      name: 'Bastião Sísmico',
      shortName: 'Bastião',
      cooldown: 7.9,
      cost: 320,
      description:
        'Faz cair blocos de pedra em ondas sobre a área alvo, esmagando hordas cercadas.',
      accentColor: '#93c5fd',
    },
  },
  harley: {
    bolaDeFogo: {
      id: 'bolaDeFogo',
      hotkey: '1',
      name: 'Bomba Caótica',
      shortName: 'Bomba',
      cooldown: 4.4,
      cost: 120,
      description:
        'Arremessa uma carga explosiva instável que detona em área e aplica queimadura.',
      accentColor: '#f43f5e',
    },
    estacaDeGelo: {
      id: 'estacaDeGelo',
      hotkey: '2',
      name: 'Estilhaço Veloz',
      shortName: 'Estilhaço',
      cooldown: 5.1,
      cost: 180,
      description:
        'Dispara um projétil cortante em linha reta que perfura inimigos e reduz a velocidade.',
      accentColor: '#fb7185',
    },
    laminaDeAgua: {
      id: 'laminaDeAgua',
      hotkey: '3',
      name: 'Varrida Rebelde',
      shortName: 'Varrida',
      cooldown: 4.7,
      cost: 220,
      description:
        'Projeta uma onda de impacto acrobática que atravessa e empurra os oponentes.',
      accentColor: '#e11d48',
    },
    chuvaDePedras: {
      id: 'chuvaDePedras',
      hotkey: '4',
      name: 'Carnaval de Estilhaços',
      shortName: 'Estilhaços',
      cooldown: 7.5,
      cost: 320,
      description:
        'Invoca múltiplos impactos em sequência sobre o alvo, causando dano pesado em área.',
      accentColor: '#fda4af',
    },
  },
  sandra: {
    bolaDeFogo: {
      id: 'bolaDeFogo',
      hotkey: '1',
      name: 'Orbe Solar',
      shortName: 'Solar',
      cooldown: 4.4,
      cost: 120,
      description:
        'Lança uma esfera incandescente do sol que explode em área e queima inimigos.',
      accentColor: '#f59e0b',
    },
    estacaDeGelo: {
      id: 'estacaDeGelo',
      hotkey: '2',
      name: 'Feixe Prisma',
      shortName: 'Prisma',
      cooldown: 5.3,
      cost: 180,
      description:
        'Dispara um raio cristalino veloz que perfura múltiplos inimigos e os retarda.',
      accentColor: '#fbbf24',
    },
    laminaDeAgua: {
      id: 'laminaDeAgua',
      hotkey: '3',
      name: 'Onda Radiante',
      shortName: 'Radiante',
      cooldown: 4.9,
      cost: 220,
      description:
        'Libera uma onda luminosa em arco largo que atravessa e empurra inimigos próximos.',
      accentColor: '#f97316',
    },
    chuvaDePedras: {
      id: 'chuvaDePedras',
      hotkey: '4',
      name: 'Erupção Áurea',
      shortName: 'Erupção',
      cooldown: 7.8,
      cost: 320,
      description:
        'Invoca meteoros dourados em ondas sobre a área escolhida com alto dano em área.',
      accentColor: '#fde047',
    },
  },
  taiga: {
    bolaDeFogo: {
      id: 'bolaDeFogo',
      hotkey: '1 · Q',
      name: 'Corte Incandescente',
      shortName: 'Q · Corte',
      cooldown: 6.5,
      cost: 60,
      description:
        'Encanta as duas lâminas da foice com fogo divino em um corte circular (dano físico + mágico e queimadura; acertar com as duas lâminas causa dano extra). Reative para cortar na direção oposta.',
      accentColor: '#fb923c',
    },
    estacaDeGelo: {
      id: 'estacaDeGelo',
      hotkey: '2 · W',
      name: 'Bênção da Guardiã',
      shortName: 'W · Bênção',
      cooldown: 8.5,
      cost: 90,
      description:
        'Cria escudo temporário com resistência a danos enquanto ativo. Sofrer dano acumula energia divina e, ao terminar ou reativar, libera uma explosão mágica ao redor.',
      accentColor: '#fbbf24',
    },
    laminaDeAgua: {
      id: 'laminaDeAgua',
      hotkey: '3 · E',
      name: 'Investida Flamejante',
      shortName: 'E · Investida',
      cooldown: 9.0,
      cost: 120,
      description:
        'Avança rapidamente arrastando a foice, ferindo inimigos atravessados e deixando um rastro de fogo contínuo. Atingir inimigos reduz parcialmente a recarga.',
      accentColor: '#f97316',
    },
    chuvaDePedras: {
      id: 'chuvaDePedras',
      hotkey: '4 · R',
      name: 'Julgamento Celestial',
      shortName: 'R · Julgamento',
      cooldown: 16.0,
      cost: 180,
      description:
        'Concentra energia divina nas lâminas e desfere um golpe devastador à frente com dano ampliado pela vida perdida, bônus no centro e breve lentidão.',
      accentColor: '#fde047',
    },
  },
  teka: {
    bolaDeFogo: {
      id: 'bolaDeFogo',
      hotkey: '1',
      name: 'Selo Violeta',
      shortName: 'Selo',
      cooldown: 4.2,
      cost: 120,
      description:
        'Lança uma carga arcana sombria que detona em área e aplica dano contínuo.',
      accentColor: '#a78bfa',
    },
    estacaDeGelo: {
      id: 'estacaDeGelo',
      hotkey: '2',
      name: 'Agulha Fantasma',
      shortName: 'Agulha',
      cooldown: 4.9,
      cost: 180,
      description:
        'Dispara um corte perfurante ultraveloz que atravessa inimigos e os retarda.',
      accentColor: '#c4b5fd',
    },
    laminaDeAgua: {
      id: 'laminaDeAgua',
      hotkey: '3',
      name: 'Corte Crepuscular',
      shortName: 'Crepúsculo',
      cooldown: 4.6,
      cost: 220,
      description:
        'Projeta uma lâmina sombria em arco que atravessa e afasta múltiplos oponentes.',
      accentColor: '#8b5cf6',
    },
    chuvaDePedras: {
      id: 'chuvaDePedras',
      hotkey: '4',
      name: 'Chuva Umbral',
      shortName: 'Umbral',
      cooldown: 7.4,
      cost: 320,
      description:
        'Invoca impactos umbrais em ondas rápidas sobre a área alvo.',
      accentColor: '#7c3aed',
    },
  },
  theo: {
    bolaDeFogo: {
      id: 'bolaDeFogo',
      hotkey: '1',
      name: 'Esfera Voltaica',
      shortName: 'Voltaica',
      cooldown: 4.5,
      cost: 120,
      description:
        'Lança um núcleo tempestuoso que explode em área ao atingir e aplica dano contínuo.',
      accentColor: '#38bdf8',
    },
    estacaDeGelo: {
      id: 'estacaDeGelo',
      hotkey: '2',
      name: 'Lança de Vento',
      shortName: 'Vento',
      cooldown: 5.2,
      cost: 180,
      description:
        'Dispara um dardo de tempestade perfurante que atravessa inimigos e os desacelera.',
      accentColor: '#7dd3fc',
    },
    laminaDeAgua: {
      id: 'laminaDeAgua',
      hotkey: '3',
      name: 'Maré Tempestuosa',
      shortName: 'Maré',
      cooldown: 5.0,
      cost: 220,
      description:
        'Projeta uma onda tempestuosa em arco largo que atravessa e empurra os alvos.',
      accentColor: '#0ea5e9',
    },
    chuvaDePedras: {
      id: 'chuvaDePedras',
      hotkey: '4',
      name: 'Tormenta Celeste',
      shortName: 'Tormenta',
      cooldown: 7.8,
      cost: 320,
      description:
        'Convoca descargas e rochas da tempestade em ondas sobre a área alvo.',
      accentColor: '#0284c7',
    },
  },
};

export interface FrancisPassiveMeta {
  name: string;
  badge: string;
  summary: string;
  effects: Array<{
    key: string;
    title: string;
    description: string;
    accentColor: string;
  }>;
}

export const FRANCIS_PASSIVE_META: FrancisPassiveMeta = {
  name: 'Coração de Granito',
  badge: 'Passiva · Sempre Ativa',
  summary:
    'A camada natural de rocha concede +50 de Vida Máxima e resistência física. Ataques básicos causam dano extra pela vida máxima, e sofrer ataques acumula até 5 Fragmentos de Granito.',
  effects: [
    {
      key: 'vigor',
      title: 'Camada de Rocha',
      description: '+50 Vida Máx., redução física passiva e golpes básicos escalados com a vida máxima.',
      accentColor: '#f59e0b',
    },
    {
      key: 'fragmentos',
      title: 'Fragmentos de Granito (5 acúmulos)',
      description:
        'Ao acumular 5 fragmentos sofrendo dano ou acertando o Q, o próximo ataque básico causa dano bônus e cura Francis.',
      accentColor: '#fbbf24',
    },
  ],
};

export interface MartinsPassiveMeta {
  name: string;
  badge: string;
  summary: string;
  effects: Array<{
    key: string;
    title: string;
    description: string;
    accentColor: string;
  }>;
}

export const MARTINS_PASSIVE_META: MartinsPassiveMeta = {
  name: 'Cadência Ancestral',
  badge: 'Passiva · Ritmo de Combate',
  summary:
    'Cada ataque básico contra um inimigo concede 1 carga de Cadência (máx. 5), aumentando a velocidade de ataque. Com 5 cargas, o próximo ataque é fortalecido (dano extra + cura) e muda de animação conforme o golpe anterior: soco, cotovelada ou chute.',
  effects: [
    {
      key: 'ritmo',
      title: 'Ritmo & Velocidade (até 5 cargas)',
      description:
        'Acertar golpes mantém o ritmo ativo (+8% de velocidade de ataque por carga). Ficar sem acertar faz as cargas decaírem gradualmente.',
      accentColor: '#fbbf24',
    },
    {
      key: 'golpe_fortalecido',
      title: 'Golpe Fortalecido (5 cargas)',
      description:
        'Causa dano adicional, cura parte da vida e varia entre soco, cotovelada ou chute de acordo com o golpe anterior. E preserva as 5 cargas.',
      accentColor: '#f59e0b',
    },
  ],
};

export interface TaigaPassiveMeta {
  name: string;
  badge: string;
  summary: string;
  effects: Array<{
    key: string;
    title: string;
    description: string;
    accentColor: string;
  }>;
}

export const TAIGA_PASSIVE_META: TaigaPassiveMeta = {
  name: 'Instinto da Divindade',
  badge: 'Passiva · Essência & Transformação',
  summary:
    'Causar dano com ataques básicos e habilidades concede Essência da Caçada (mais essência corpo a corpo e em eliminações). Ao atingir 100%, Taiga transforma-se permanentemente em tigresa sobrenatural, substituindo suas habilidades.',
  effects: [
    {
      key: 'essencia',
      title: 'Essência da Caçada (0% → 100%)',
      description:
        'Golpes corpo a corpo e participações em eliminações aceleram o ganho de Essência até desbloquear a forma de Predadora.',
      accentColor: '#fb923c',
    },
    {
      key: 'forma_tigresa',
      title: 'Tigresa Sobrenatural (Permanente)',
      description:
        'Substitui Q, W, E e R por habilidades de predadora e aplica Marca de Caça (atacar alvos marcados causa dano adicional e cura).',
      accentColor: '#34d399',
    },
  ],
};

export const TAIGA_TIGER_SKILLS: Record<BielSkillId, BielSkillMeta> = {
  bolaDeFogo: {
    id: 'bolaDeFogo',
    hotkey: '1 · Q',
    name: 'Garras da Predadora',
    shortName: 'Q · Garras',
    cooldown: 5.0,
    cost: 60,
    description:
      'Executa um corte horizontal e um corte cruzado (+dano). Acertar ambos no mesmo inimigo aplica Marca de Caça; atacar marcados causa dano extra e cura.',
    accentColor: '#34d399',
  },
  estacaDeGelo: {
    id: 'estacaDeGelo',
    hotkey: '2 · W',
    name: 'Rugido da Divindade',
    shortName: 'W · Rugido',
    cooldown: 9.5,
    cost: 90,
    description:
      'Após breve preparação, libera um rugido sobrenatural que causa dano mágico em área, atordoa os inimigos e aplica Marca de Caça.',
    accentColor: '#fde047',
  },
  laminaDeAgua: {
    id: 'laminaDeAgua',
    hotkey: '3 · E',
    name: 'Salto do Caçador',
    shortName: 'E · Salto',
    cooldown: 10.5,
    cost: 120,
    description:
      'Salta sobre obstáculos baixos e unidades (sem atravessar paredes grandes), causando dano ao aterrissar e dano extra em marcados. Eliminar reduz muito a recarga.',
    accentColor: '#10b981',
  },
  chuvaDePedras: {
    id: 'chuvaDePedras',
    hotkey: '4 · R',
    name: 'Execução do Predador',
    shortName: 'R · Execução',
    cooldown: 16.0,
    cost: 180,
    description:
      'Avança sobre um inimigo próximo em perseguição sobrenatural com cortes de garra e mordida divina final escalada pela vida perdida. Eliminar cura e acelera.',
    accentColor: '#fb7185',
  },
};

export const FRANCIS_COLOSSUS_SKILLS: Record<BielSkillId, BielSkillMeta> = {
  bolaDeFogo: {
    id: 'bolaDeFogo',
    hotkey: '1 · Q',
    name: 'Punho da Ruína',
    shortName: 'Q · Ruína',
    cooldown: 4.0,
    cost: 0,
    description:
      'O Colosso ergue o braço e esmaga o solo com impacto pesado, causando dano em área e empurrando inimigos (dano bônus no centro).',
    accentColor: '#f59e0b',
  },
  estacaDeGelo: {
    id: 'estacaDeGelo',
    hotkey: '2 · W',
    name: 'Fortaleza Viva',
    shortName: 'W · Fortaleza',
    cooldown: 6.5,
    cost: 0,
    description:
      'O Colosso cruza os braços e endurece sua rocha, ganhando escudo e alta redução de dano enquanto se move mais devagar.',
    accentColor: '#d97706',
  },
  laminaDeAgua: {
    id: 'laminaDeAgua',
    hotkey: '3 · E',
    name: 'Passos da Montanha',
    shortName: 'E · Passos',
    cooldown: 5.5,
    cost: 0,
    description:
      'O Colosso avança em investida pesada, empurrando adversários no caminho e causando um pequeno terremoto ao parar.',
    accentColor: '#ea580c',
  },
  chuvaDePedras: {
    id: 'chuvaDePedras',
    hotkey: '4 · R',
    name: 'Recolher Colosso',
    shortName: 'R · Recolher',
    cooldown: 18.0,
    cost: 0,
    description:
      'Desfaz o Colosso e devolve a energia dourada pelo solo até Francis, encerrando o controle remoto antes do tempo limite.',
    accentColor: '#fbbf24',
  },
};

export function getHeroSkillMeta(
  character: CharacterId | undefined,
  skillId: BielSkillId,
): BielSkillMeta {
  const table = (character && HERO_SKILL_META[character]) || BIEL_SKILL_META;
  return table[skillId] ?? BIEL_SKILL_META[skillId];
}

export function getEffectiveHeroSkillMeta(
  character: CharacterId | undefined,
  skillId: BielSkillId,
  francisColossusActive?: boolean,
  taigaTigerForm?: boolean,
): BielSkillMeta {
  if (character === 'francis' && francisColossusActive) {
    return FRANCIS_COLOSSUS_SKILLS[skillId];
  }
  if (character === 'taiga' && taigaTigerForm) {
    return TAIGA_TIGER_SKILLS[skillId];
  }
  return getHeroSkillMeta(character, skillId);
}

export function isValidBielSkillId(id: unknown): id is BielSkillId {
  return (
    typeof id === 'string' &&
    BIEL_SKILL_ORDER.includes(id as BielSkillId)
  );
}

export function sanitizeUnlockedSkills(raw: unknown): BielSkillId[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<BielSkillId>();
  const out: BielSkillId[] = [];
  for (const item of raw) {
    if (isValidBielSkillId(item) && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

export function sanitizeEquippedSkills(
  rawEquipped: unknown,
  unlocked?: readonly BielSkillId[],
): BielSkillId[] {
  if (!Array.isArray(rawEquipped)) return [];
  const allowed = unlocked ? new Set<BielSkillId>(unlocked) : null;
  const seen = new Set<BielSkillId>();
  const out: BielSkillId[] = [];
  for (const item of rawEquipped) {
    if (!isValidBielSkillId(item) || seen.has(item)) continue;
    if (allowed && !allowed.has(item)) continue;
    seen.add(item);
    out.push(item);
    if (out.length >= MAX_EQUIPPED_SKILLS) break;
  }
  return out;
}

export function createInitialBielSkillCooldowns(): BielSkillCooldowns {
  return {
    bolaDeFogo: 0,
    estacaDeGelo: 0,
    laminaDeAgua: 0,
    chuvaDePedras: 0,
  };
}

export function sanitizeBielSkillCooldowns(
  raw?: Partial<BielSkillCooldowns> | null,
): BielSkillCooldowns {
  const base = createInitialBielSkillCooldowns();
  if (!raw) return base;
  for (const id of BIEL_SKILL_ORDER) {
    const val = Number(raw[id]);
    base[id] = Number.isFinite(val) && val > 0 ? val : 0;
  }
  return base;
}
