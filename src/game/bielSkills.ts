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
      hotkey: '1',
      name: 'Punho Meteoro',
      shortName: 'Meteoro',
      cooldown: 4.5,
      cost: 120,
      description:
        'Projeta uma onda flamejante de impacto que explode no alvo e incendeia inimigos próximos.',
      accentColor: '#f59e0b',
    },
    estacaDeGelo: {
      id: 'estacaDeGelo',
      hotkey: '2',
      name: 'Investida Sônica',
      shortName: 'Sônica',
      cooldown: 5.0,
      cost: 180,
      description:
        'Dispara um golpe de pressão comprimida que perfura inimigos em linha e os desacelera.',
      accentColor: '#fbbf24',
    },
    laminaDeAgua: {
      id: 'laminaDeAgua',
      hotkey: '3',
      name: 'Onda de Choque',
      shortName: 'Choque',
      cooldown: 4.8,
      cost: 220,
      description:
        'Libera uma onda marcial larga que atravessa e arremessa inimigos com alto recuo.',
      accentColor: '#f97316',
    },
    chuvaDePedras: {
      id: 'chuvaDePedras',
      hotkey: '4',
      name: 'Fúria Sísmica',
      shortName: 'Sísmica',
      cooldown: 7.6,
      cost: 320,
      description:
        'Desencadeia tremores sucessivos na área alvo, esmagando e afastando inimigos cercados.',
      accentColor: '#ea580c',
    },
  },
  francis: {
    bolaDeFogo: {
      id: 'bolaDeFogo',
      hotkey: '1',
      name: 'Martelo Flamejante',
      shortName: 'Brasa',
      cooldown: 4.8,
      cost: 120,
      description:
        'Arremessa uma onda de magma que detona em grande raio e queima os inimigos atingidos.',
      accentColor: '#fb923c',
    },
    estacaDeGelo: {
      id: 'estacaDeGelo',
      hotkey: '2',
      name: 'Quebra-Gelo',
      shortName: 'Quebra',
      cooldown: 5.4,
      cost: 180,
      description:
        'Dispara um impacto glacial pesado que perfura alvos e reduz drasticamente o avanço.',
      accentColor: '#38bdf8',
    },
    laminaDeAgua: {
      id: 'laminaDeAgua',
      hotkey: '3',
      name: 'Varrida Colossal',
      shortName: 'Varrida',
      cooldown: 5.2,
      cost: 220,
      description:
        'Onda colossal em arco gigante que atravessa e repele todos os inimigos da frente.',
      accentColor: '#fbbf24',
    },
    chuvaDePedras: {
      id: 'chuvaDePedras',
      hotkey: '4',
      name: 'Juízo Tectônico',
      shortName: 'Tectônico',
      cooldown: 8.0,
      cost: 320,
      description:
        'Faz cair rochas colossais em ondas sobre a área escolhida com dano massivo.',
      accentColor: '#d97706',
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
      hotkey: '1',
      name: 'Rugido Ardente',
      shortName: 'Rugido',
      cooldown: 4.5,
      cost: 120,
      description:
        'Projeta uma rajada selvagem que explode ao atingir o alvo e aplica dano contínuo.',
      accentColor: '#34d399',
    },
    estacaDeGelo: {
      id: 'estacaDeGelo',
      hotkey: '2',
      name: 'Presa da Tundra',
      shortName: 'Presa',
      cooldown: 5.0,
      cost: 180,
      description:
        'Dispara uma lança gélida que perfura vários inimigos em linha e os desacelera.',
      accentColor: '#6ee7b7',
    },
    laminaDeAgua: {
      id: 'laminaDeAgua',
      hotkey: '3',
      name: 'Golpe de Vendaval',
      shortName: 'Vendaval',
      cooldown: 4.8,
      cost: 220,
      description:
        'Varre a área frontal com uma onda cortante que empurra todos os inimigos.',
      accentColor: '#10b981',
    },
    chuvaDePedras: {
      id: 'chuvaDePedras',
      hotkey: '4',
      name: 'Avalanche Primitiva',
      shortName: 'Avalanche',
      cooldown: 7.6,
      cost: 320,
      description:
        'Desencadeia quedas de rochas sucessivas na área alvo para esmagar os inimigos.',
      accentColor: '#059669',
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

export function getHeroSkillMeta(
  character: CharacterId | undefined,
  skillId: BielSkillId,
): BielSkillMeta {
  const table = (character && HERO_SKILL_META[character]) || BIEL_SKILL_META;
  return table[skillId] ?? BIEL_SKILL_META[skillId];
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
