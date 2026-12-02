import type {
  NpcId,
  QuestStage,
  QuestStateEntry,
  QuestStateMap,
  QuestStatus,
  ZoneId,
} from './types.ts';

export const NPC_INTERACT_RADIUS = 3.6;

export interface NpcQuestDialogues {
  main: {
    available: string[];
    active: string[];
    ready: string[];
    awaitingBoss: string[];
  };
  extra: {
    available: string[];
    active: string[];
    ready: string[];
    completed: string[];
  };
}

export interface NpcQuestDefinition {
  id: NpcId;
  name: string;
  role: string;
  zone: ZoneId;
  x: number;
  z: number;
  yaw: number;
  accentHex: number;
  accentColor: string;
  bossName: string;
  questTitle: string;
  questDescription: string;
  targetKills: number;
  rewardGold: number;
  extraQuestTitle: string;
  extraQuestDescription: string;
  extraTargetKills: number;
  extraRewardGold: number;
  dialogues: NpcQuestDialogues;
}

export const NPC_DEFINITIONS: Record<NpcId, NpcQuestDefinition> = {
  npc_p1: {
    id: 'npc_p1',
    name: 'Guardião Lira',
    role: 'Patrulheiro da Clareira',
    zone: 1,
    x: 11.5,
    z: 11.5,
    yaw: -Math.PI * 0.78,
    accentHex: 0x34d399,
    accentColor: '#34d399',
    bossName: 'Titã da Clareira',
    questTitle: 'Praga na Clareira',
    questDescription: 'Derrote 4 monstros na Parte 1 (Clareira).',
    targetKills: 4,
    rewardGold: 90,
    extraQuestTitle: 'Expurgo Pós-Titã',
    extraQuestDescription:
      'Com o Titã caído, derrote 6 monstros remanescentes na Parte 1 (Clareira).',
    extraTargetKills: 6,
    extraRewardGold: 180,
    dialogues: {
      main: {
        available: [
          'Saudações, aventureiro! A seiva corrompida transformou as criaturas da Clareira em uma ameaça constante.',
          'Preciso que contenha o avanço delas antes que cheguem perto do Altar. Derrote 4 monstros por aqui e eu o recompensarei bem.',
        ],
        active: [
          'As criaturas ainda rondam entre as árvores da Clareira. Continue firme até derrotar todas que combinamos!',
        ],
        ready: [
          'Excelente trabalho! A borda do Altar já está bem mais segura graças a você.',
          'Aqui está o ouro prometido. Mas fique alerta: o Titã da Clareira ainda guarda o norte desta floresta.',
        ],
        awaitingBoss: [
          'Você já limpou os arredores, mas o Titã da Clareira continua de pé ao norte.',
          'Quando derrotar o chefe desta fase, volte falar comigo — terei uma missão extra esperando por você!',
        ],
      },
      extra: {
        available: [
          'Incrível! Sentimos o chão tremer quando você derrubou o Titã da Clareira!',
          'Com a queda dele, algumas criaturas ficaram enfurecidas e desorientadas pela mata. Se derrotar mais 6 monstros na Parte 1, garantirei um prêmio dobrado!',
        ],
        active: [
          'Sem o Titã para guiá-las, as feras da Clareira estão dispersas. Elimine as restantes para selar a paz por aqui!',
        ],
        ready: [
          'Formidável! A Clareira finalmente respira em segurança graças à sua lâmina e magia.',
          'Aceite esta recompensa extra de patrulheiro. Siga firme rumo às Ruínas ao norte!',
        ],
        completed: [
          'A Clareira inteira deve sua paz a você, guardião. Use suas forças para vencer os perigos além da ponte!',
        ],
      },
    },
  },
  npc_p2: {
    id: 'npc_p2',
    name: 'Erudita Vesper',
    role: 'Estudiosa das Ruínas',
    zone: 2,
    x: -12.5,
    z: -33.5,
    yaw: Math.PI * 0.72,
    accentHex: 0xc084fc,
    accentColor: '#c084fc',
    bossName: 'Senhor de Obsidiana',
    questTitle: 'Ecos das Ruínas',
    questDescription: 'Derrote 5 monstros na Parte 2 (Ruínas).',
    targetKills: 5,
    rewardGold: 220,
    extraQuestTitle: 'Fragmentos do Soberano',
    extraQuestDescription:
      'Após a queda do Senhor de Obsidiana, derrote 8 monstros na Parte 2 (Ruínas).',
    extraTargetKills: 8,
    extraRewardGold: 420,
    dialogues: {
      main: {
        available: [
          'Ah, finalmente alguém capaz de cruzar a ponte! Estas ruínas vibram com ecos arcanos instáveis.',
          'Os espectros e guardiões de obsidiana não me deixam estudar os monólitos. Derrote 5 monstros por aqui e dividirei minhas reservas de ouro com você.',
        ],
        active: [
          'Os ecos continuam fortes entre os pilares quebrados. Derrote os monstros das Ruínas e retorne para mim!',
        ],
        ready: [
          'Fascinante! As leituras arcanas já se estabilizaram perto deste acampamento.',
          'Receba sua recompensa. Se ousar enfrentar o Senhor de Obsidiana, retorne depois para um último encargo.',
        ],
        awaitingBoss: [
          'Meus estudos avançam bem, mas a presença do Senhor de Obsidiana ainda distorce todas as runas.',
          'Derrote o chefe desta fase e volte a conversar comigo para liberar uma missão extra valiosa!',
        ],
      },
      extra: {
        available: [
          'O Senhor de Obsidiana tombou! A energia sombria que ele concentrava acabou se espalhando pelos vestígios das ruínas.',
          'Preciso conter esses fragmentos vivos antes que reergam novas sentinelas. Derrote 8 monstros na Parte 2 e lhe pagarei 420 de ouro!',
        ],
        active: [
          'Os resquícios do Soberano ainda despertam criaturas pela região. Falta pouco para purificar as Ruínas!',
        ],
        ready: [
          'Brilhante! Agora os registros antigos das Ruínas estão completamente protegidos.',
          'Aqui está sua recompensa especial. A Cidadela Abissal ao norte guarda desafios ainda maiores.',
        ],
        completed: [
          'Seu nome ficará gravado nas crônicas destas ruínas. Que sua luz alcance até mesmo a Cidadela Abissal!',
        ],
      },
    },
  },
  npc_p3: {
    id: 'npc_p3',
    name: 'Sentinela Kael',
    role: 'Vanguarda Abissal',
    zone: 3,
    x: 13.0,
    z: -101.5,
    yaw: -Math.PI * 0.72,
    accentHex: 0xf43f5e,
    accentColor: '#f43f5e',
    bossName: 'Monarca Abissal',
    questTitle: 'Expurgo Abissal',
    questDescription: 'Derrote 6 monstros na Parte 3 (Cidadela Abissal).',
    targetKills: 6,
    rewardGold: 450,
    extraQuestTitle: 'Purificação da Cidadela',
    extraQuestDescription:
      'Sem o Monarca Abissal no trono, derrote 10 monstros na Parte 3 (Cidadela Abissal).',
    extraTargetKills: 10,
    extraRewardGold: 850,
    dialogues: {
      main: {
        available: [
          'Mantenha a guarda alta, guerreiro. Você pisou no coração da Cidadela Abissal.',
          'Aranhas peçonhentas, sentinelas rúnicas e colossos protegem o caminho até o trono. Quebre a linha inimiga derrotando 6 monstros daqui.',
        ],
        active: [
          'Não recue agora! Derrube os defensores da Cidadela Abissal e volte para receber seu pagamento.',
        ],
        ready: [
          'Você luta como uma tempestade! A primeira linha da cidadela cedeu diante de você.',
          'Tome este ouro de guerra. Se conseguir derrubar o Monarca Abissal, terei uma última ordem de honra.',
        ],
        awaitingBoss: [
          'A vanguarda já sente o peso dos seus ataques, mas o Monarca Abissal ainda reina no fundo da cidadela.',
          'Quando o Monarca cair, volte falar comigo para assumir a missão extra da Cidadela!',
        ],
      },
      extra: {
        available: [
          'Você realmente derrotou o Monarca Abissal! O trono das trevas foi partido ao meio!',
          'Mesmo sem seu soberano, a guarda fanática da cidadela continua lutando até o fim. Derrote 10 monstros na Parte 3 para concluir a purificação total!',
        ],
        active: [
          'Elimine os últimos guardiões leais ao Monarca. A Cidade Humana além da ponte aguarda sua vitória!',
        ],
        ready: [
          'Lendário! Nenhum exército abissal voltará a marchar contra a Cidade Humana!',
          'Pegue todo este tesouro de guerra — você provou ser o verdadeiro campeão destas terras!',
        ],
        completed: [
          'Vitória absoluta na Cidadela Abissal. Siga em paz para o Santuário da Cidade Humana, herói!',
        ],
      },
    },
  },
};

export const NPC_ORDER: NpcId[] = ['npc_p1', 'npc_p2', 'npc_p3'];

export function getNpcIdForZone(zone: ZoneId): NpcId | null {
  return zone === 1 ? 'npc_p1' : zone === 2 ? 'npc_p2' : zone === 3 ? 'npc_p3' : null;
}

export function isZoneBossDefeated(
  zone: ZoneId,
  flags: {
    zone1BossDefeated: boolean;
    zone2BossDefeated: boolean;
    zone3BossDefeated?: boolean;
  },
): boolean {
  if (zone === 1) return Boolean(flags.zone1BossDefeated);
  if (zone === 2) return Boolean(flags.zone2BossDefeated);
  if (zone === 3) return Boolean(flags.zone3BossDefeated);
  return false;
}

export interface ResolvedNpcQuestView {
  stage: QuestStage;
  status: QuestStatus;
  progress: number;
  targetKills: number;
  rewardGold: number;
  questTitle: string;
  questDescription: string;
  extraUnlocked: boolean;
  dialogueLines: string[];
}

export function resolveNpcQuestView(
  id: NpcId,
  entry: QuestStateEntry,
  bossDefeated: boolean,
): ResolvedNpcQuestView {
  const def = NPC_DEFINITIONS[id];
  if (entry.status !== 'completed') {
    return {
      stage: 'main',
      status: entry.status,
      progress: entry.progress,
      targetKills: def.targetKills,
      rewardGold: def.rewardGold,
      questTitle: def.questTitle,
      questDescription: def.questDescription,
      extraUnlocked: false,
      dialogueLines: def.dialogues.main[entry.status],
    };
  }

  if (!bossDefeated) {
    return {
      stage: 'main',
      status: 'completed',
      progress: def.targetKills,
      targetKills: def.targetKills,
      rewardGold: def.rewardGold,
      questTitle: def.questTitle,
      questDescription: def.questDescription,
      extraUnlocked: false,
      dialogueLines: def.dialogues.main.awaitingBoss,
    };
  }

  const extraStatus: QuestStatus = entry.extraStatus ?? 'available';
  const extraProgress = Math.max(
    0,
    Math.min(def.extraTargetKills, entry.extraProgress ?? 0),
  );
  return {
    stage: 'extra',
    status: extraStatus,
    progress: extraProgress,
    targetKills: def.extraTargetKills,
    rewardGold: def.extraRewardGold,
    questTitle: def.extraQuestTitle,
    questDescription: def.extraQuestDescription,
    extraUnlocked: true,
    dialogueLines: def.dialogues.extra[extraStatus],
  };
}

export function createInitialQuestMap(): QuestStateMap {
  return {
    npc_p1: {
      status: 'available',
      progress: 0,
      extraStatus: 'available',
      extraProgress: 0,
    },
    npc_p2: {
      status: 'available',
      progress: 0,
      extraStatus: 'available',
      extraProgress: 0,
    },
    npc_p3: {
      status: 'available',
      progress: 0,
      extraStatus: 'available',
      extraProgress: 0,
    },
  };
}

export function sanitizeQuestMap(
  raw?: Partial<QuestStateMap> | null,
): QuestStateMap {
  const base = createInitialQuestMap();
  if (!raw) return base;

  for (const id of NPC_ORDER) {
    const entry = raw[id];
    if (!entry) continue;
    const def = NPC_DEFINITIONS[id];
    const progress = Math.max(
      0,
      Math.min(def.targetKills, Math.round(Number(entry.progress) || 0)),
    );
    const validStatus: QuestStatus =
      entry.status === 'available' ||
      entry.status === 'active' ||
      entry.status === 'ready' ||
      entry.status === 'completed'
        ? entry.status
        : 'available';

    const extraProgress = Math.max(
      0,
      Math.min(
        def.extraTargetKills,
        Math.round(Number(entry.extraProgress) || 0),
      ),
    );
    const validExtraStatus: QuestStatus =
      entry.extraStatus === 'available' ||
      entry.extraStatus === 'active' ||
      entry.extraStatus === 'ready' ||
      entry.extraStatus === 'completed'
        ? entry.extraStatus
        : 'available';

    base[id] = {
      status:
        validStatus === 'active' && progress >= def.targetKills
          ? 'ready'
          : validStatus,
      progress,
      extraStatus:
        validExtraStatus === 'active' && extraProgress >= def.extraTargetKills
          ? 'ready'
          : validExtraStatus,
      extraProgress,
    };
  }
  return base;
}

export function areAllQuestsCompleted(quests: QuestStateMap): boolean {
  return NPC_ORDER.every(
    (id) =>
      quests[id]?.status === 'completed' &&
      quests[id]?.extraStatus === 'completed',
  );
}

