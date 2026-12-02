import type { UpgradeCategory, UpgradeKind, Upgrades } from './types.ts';

export interface UpgradeDefinition {
  kind: UpgradeKind;
  field: keyof Upgrades;
  category: UpgradeCategory;
  label: string;
  detail: string;
  baseCost: number;
}

export const UPGRADE_CATEGORIES: Array<{
  id: UpgradeCategory;
  label: string;
  shortLabel: string;
}> = [
  { id: 'ofensivo', label: 'Ofensivos', shortLabel: 'Ofensivos' },
  { id: 'mobilidade', label: 'Mobilidade', shortLabel: 'Mobilidade' },
  { id: 'defensivo', label: 'Defensivos', shortLabel: 'Defensivos' },
  { id: 'progressao', label: 'Progressão', shortLabel: 'Progressão' },
  { id: 'utilidade', label: 'Utilidade', shortLabel: 'Utilidade' },
];

export const UPGRADE_DEFINITIONS: UpgradeDefinition[] = [
  // Atributos ofensivos
  {
    kind: 'PoderArcano',
    field: 'poderArcano',
    category: 'ofensivo',
    label: 'Poder de Ataque',
    detail: 'Aumenta gradualmente o dano do ataque básico.',
    baseCost: 35,
  },
  {
    kind: 'Cadencia',
    field: 'cadencia',
    category: 'ofensivo',
    label: 'Cadência',
    detail: 'Aumenta ataques base/s e concede chance de Golpe Duplo instantâneo (+7% por nível).',
    baseCost: 40,
  },
  {
    kind: 'Precisao',
    field: 'precisao',
    category: 'ofensivo',
    label: 'Precisão',
    detail: 'Aumenta a chance de acerto crítico (+5% por nível).',
    baseCost: 45,
  },
  {
    kind: 'DanoCritico',
    field: 'danoCritico',
    category: 'ofensivo',
    label: 'Dano Crítico',
    detail: 'Aumenta o multiplicador de dano crítico (+20% por nível).',
    baseCost: 50,
  },
  {
    kind: 'Perfuracao',
    field: 'perfuracao',
    category: 'ofensivo',
    label: 'Perfuração',
    detail: 'Permite que projéteis atravessem +1 inimigo por nível.',
    baseCost: 60,
  },
  {
    kind: 'AreaDeEfeito',
    field: 'areaDeEfeito',
    category: 'ofensivo',
    label: 'Área de Efeito',
    detail: 'Aumenta o tamanho das habilidades e golpes (+12% por nível).',
    baseCost: 45,
  },
  {
    kind: 'Alcance',
    field: 'alcance',
    category: 'ofensivo',
    label: 'Alcance',
    detail: 'Aumenta a distância dos ataques e projéteis (+12% por nível).',
    baseCost: 40,
  },
  {
    kind: 'Multidisparo',
    field: 'multidisparo',
    category: 'ofensivo',
    label: 'Multidisparo',
    detail: 'Dispara projéteis adicionais à distância ou ondas de impacto extras no corpo a corpo (+14% por nível).',
    baseCost: 65,
  },
  {
    kind: 'Ricochete',
    field: 'ricochete',
    category: 'ofensivo',
    label: 'Ricochete',
    detail: 'Projéteis podem ricochetear e atingir outros inimigos.',
    baseCost: 60,
  },
  {
    kind: 'DanoContinuo',
    field: 'danoContinuo',
    category: 'ofensivo',
    label: 'Dano Contínuo',
    detail: 'Aumenta o dano de efeitos contínuos como fogo e veneno.',
    baseCost: 45,
  },

  // Atributos de mobilidade
  {
    kind: 'Agilidade',
    field: 'agilidade',
    category: 'mobilidade',
    label: 'Agilidade',
    detail: 'Aumenta a velocidade de movimento.',
    baseCost: 30,
  },
  {
    kind: 'Aceleracao',
    field: 'aceleracao',
    category: 'mobilidade',
    label: 'Aceleração',
    detail: 'Aumenta a rapidez com que atinge a velocidade máxima.',
    baseCost: 30,
  },
  {
    kind: 'Esquiva',
    field: 'esquiva',
    category: 'mobilidade',
    label: 'Esquiva',
    detail: 'Amplia a invulnerabilidade do Dash manual (Shift) (+0.05s por nível).',
    baseCost: 50,
  },
  {
    kind: 'VelocidadeDeAtaque',
    field: 'velocidadeDeAtaque',
    category: 'mobilidade',
    label: 'Velocidade de Ataque',
    detail: 'Reduz intervalo entre ataques (-7%/nível) e acelera projéteis (+8%/nível).',
    baseCost: 45,
  },
  {
    kind: 'Impulso',
    field: 'impulso',
    category: 'mobilidade',
    label: 'Impulso',
    detail: 'Reduz recarga do Dash manual (Shift) (-12%/nível) e amplia distância e velocidade.',
    baseCost: 40,
  },

  // Atributos defensivos
  {
    kind: 'Vitalidade',
    field: 'vitalidade',
    category: 'defensivo',
    label: 'Vitalidade',
    detail: '+20 Vida Máxima e regeneração.',
    baseCost: 35,
  },
  {
    kind: 'Regeneracao',
    field: 'regeneracao',
    category: 'defensivo',
    label: 'Regeneração',
    detail: 'Recupera vida gradualmente (+1.2 HP/s por nível).',
    baseCost: 35,
  },
  {
    kind: 'Armadura',
    field: 'armadura',
    category: 'defensivo',
    label: 'Armadura',
    detail: 'Reduz o dano recebido dos inimigos.',
    baseCost: 45,
  },
  {
    kind: 'Resistencia',
    field: 'resistencia',
    category: 'defensivo',
    label: 'Resistência',
    detail: 'Reduz efeitos negativos e danos de chefes/abissais.',
    baseCost: 40,
  },
  {
    kind: 'Escudo',
    field: 'escudo',
    category: 'defensivo',
    label: 'Escudo',
    detail: 'Concede proteção adicional regenerável (+18 por nível).',
    baseCost: 50,
  },
  {
    kind: 'Tenacidade',
    field: 'tenacidade',
    category: 'defensivo',
    label: 'Tenacidade',
    detail: 'Reduz a duração de atordoamentos e lentidão.',
    baseCost: 40,
  },
  {
    kind: 'Ressurgimento',
    field: 'ressurgimento',
    category: 'defensivo',
    label: 'Ressurgimento',
    detail: 'Permite reviver uma vez após morrer.',
    baseCost: 120,
  },

  // Atributos de progressão
  {
    kind: 'Sorte',
    field: 'sorte',
    category: 'progressao',
    label: 'Sorte',
    detail: 'Aumenta a chance de encontrar itens raros.',
    baseCost: 45,
  },
  {
    kind: 'Experiencia',
    field: 'experiencia',
    category: 'progressao',
    label: 'Experiência',
    detail: 'Aumenta a experiência recebida em combate.',
    baseCost: 40,
  },
  {
    kind: 'Ganancia',
    field: 'ganancia',
    category: 'progressao',
    label: 'Ganância',
    detail: 'Aumenta a quantidade de moedas obtidas (+12% por nível).',
    baseCost: 45,
  },
  {
    kind: 'Magnetismo',
    field: 'magnetismo',
    category: 'progressao',
    label: 'Magnetismo',
    detail: 'Aumenta o alcance de coleta de itens (+1.2m por nível).',
    baseCost: 30,
  },
  {
    kind: 'Descoberta',
    field: 'descoberta',
    category: 'progressao',
    label: 'Descoberta',
    detail: 'Melhora tesouros e recarga dos Baús do mapa, além de gerar drops extras em combate.',
    baseCost: 55,
  },
  {
    kind: 'Reciclagem',
    field: 'reciclagem',
    category: 'progressao',
    label: 'Reciclagem',
    detail: 'Chance de recuperar parte do custo ao melhorar atributos.',
    baseCost: 50,
  },

  // Utilidade e habilidades especiais
  {
    kind: 'Mochila',
    field: 'mochila',
    category: 'utilidade',
    label: 'Mochila',
    detail: '+2 espaços para carregar drops.',
    baseCost: 35,
  },
  {
    kind: 'Duracao',
    field: 'duracao',
    category: 'utilidade',
    label: 'Duração',
    detail: 'Aumenta o tempo de permanência das habilidades (+12% por nível).',
    baseCost: 40,
  },
  {
    kind: 'ReducaoDeRecarga',
    field: 'reducaoDeRecarga',
    category: 'utilidade',
    label: 'Redução de Recarga',
    detail: 'Reduz o tempo de recarga das habilidades (-8% por nível).',
    baseCost: 45,
  },
  {
    kind: 'Invocacao',
    field: 'invocacao',
    category: 'utilidade',
    label: 'Invocação',
    detail: 'Aumenta o poder dos aliados invocados.',
    baseCost: 65,
  },
  {
    kind: 'Aura',
    field: 'aura',
    category: 'utilidade',
    label: 'Aura',
    detail: 'Emite pulsos ao redor e aumenta seu alcance.',
    baseCost: 50,
  },
  {
    kind: 'Drenagem',
    field: 'drenagem',
    category: 'utilidade',
    label: 'Drenagem',
    detail: 'Recupera vida ao causar dano aos inimigos.',
    baseCost: 55,
  },
  {
    kind: 'Explosao',
    field: 'explosao',
    category: 'utilidade',
    label: 'Explosão',
    detail: 'Inimigos derrotados têm chance de explodir.',
    baseCost: 60,
  },
  {
    kind: 'Execucao',
    field: 'execucao',
    category: 'utilidade',
    label: 'Execução',
    detail: 'Causa dano adicional contra inimigos com pouca vida.',
    baseCost: 55,
  },
];

export const UPGRADE_ORDER: UpgradeKind[] = UPGRADE_DEFINITIONS.map(
  (def) => def.kind,
);

export const UPGRADE_META: Record<UpgradeKind, UpgradeDefinition> =
  UPGRADE_DEFINITIONS.reduce(
    (acc, def) => {
      acc[def.kind] = def;
      return acc;
    },
    {} as Record<UpgradeKind, UpgradeDefinition>,
  );

export function createInitialUpgrades(): Upgrades {
  return {
    poderArcano: 0,
    cadencia: 0,
    precisao: 0,
    danoCritico: 0,
    perfuracao: 0,
    areaDeEfeito: 0,
    alcance: 0,
    multidisparo: 0,
    ricochete: 0,
    danoContinuo: 0,
    agilidade: 0,
    aceleracao: 0,
    esquiva: 0,
    velocidadeDeAtaque: 0,
    impulso: 0,
    vitalidade: 0,
    regeneracao: 0,
    armadura: 0,
    resistencia: 0,
    escudo: 0,
    tenacidade: 0,
    ressurgimento: 0,
    sorte: 0,
    experiencia: 0,
    ganancia: 0,
    magnetismo: 0,
    descoberta: 0,
    reciclagem: 0,
    mochila: 0,
    duracao: 0,
    reducaoDeRecarga: 0,
    invocacao: 0,
    aura: 0,
    drenagem: 0,
    explosao: 0,
    execucao: 0,
  };
}

export function sanitizeUpgrades(
  raw?: Partial<Upgrades> | Record<string, unknown> | null,
): Upgrades {
  const out = createInitialUpgrades();
  if (!raw || typeof raw !== 'object') return out;
  const record = raw as Record<string, unknown>;
  for (const def of UPGRADE_DEFINITIONS) {
    const val = Number(record[def.field] ?? 0);
    out[def.field] = Number.isFinite(val)
      ? Math.max(0, Math.min(999, Math.round(val)))
      : 0;
  }
  return out;
}

export function getUpgradeLevel(upgrades: Upgrades, kind: UpgradeKind): number {
  return upgrades[UPGRADE_META[kind].field] ?? 0;
}

export function getUpgradeCost(upgrades: Upgrades, kind: UpgradeKind): number {
  const level = getUpgradeLevel(upgrades, kind);
  return Math.round(UPGRADE_META[kind].baseCost * Math.pow(1.28, level) + level * 12);
}

export function buildUpgradeCosts(
  upgrades: Upgrades,
): Record<UpgradeKind, number> {
  const costs = {} as Record<UpgradeKind, number>;
  for (const def of UPGRADE_DEFINITIONS) {
    costs[def.kind] = getUpgradeCost(upgrades, def.kind);
  }
  return costs;
}

export function sumUpgradeLevels(
  upgrades?: Partial<Upgrades> | Record<string, unknown> | null,
): number {
  const clean = sanitizeUpgrades(upgrades);
  let total = 0;
  for (const def of UPGRADE_DEFINITIONS) {
    total += clean[def.field];
  }
  return total;
}
