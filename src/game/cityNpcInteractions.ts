import { CityNpcServiceKind } from './types';

export interface CityNpcTopic {
  label: string;
  reply: string;
}

export interface CityNpcServiceSpec {
  kind: CityNpcServiceKind;
  buttonLabel: string;
  goldCost: number;
  healAmount: number; // 0 = full HP for heal_free/heal_paid/heal_arcane
}

export interface CityNpcProfile {
  id: string;
  name: string;
  role: string;
  accentColor: string;
  greeting: string[];
  topics: readonly [CityNpcTopic, CityNpcTopic];
  service?: CityNpcServiceSpec;
}

export const CITY_NPC_INTERACT_RADIUS = 3.0;

export const CITY_NPC_PROFILES: Record<string, CityNpcProfile> = {
  city_gate_guard_w: {
    id: 'city_gate_guard_w',
    name: 'Capitão Valen',
    role: 'Guarda do Portão Oeste',
    accentColor: '#60a5fa',
    greeting: [
      'Alto lá, viajante! Ah, você cruzou a ponte da Cidadela Abissal — então é aliado da Cidade Humana.',
      'As muralhas ficam em paz enquanto guerreiros como você mantiverem as sombras longe dos portões.',
    ],
    topics: [
      {
        label: 'Como está a cidade?',
        reply:
          'Movimentada e segura! Os comerciantes reabriram a Praça da Fonte e o Santuário ao norte brilha com força renovada.',
      },
      {
        label: 'Dica para a Cidadela',
        reply:
          'Se pretende voltar para enfrentar o Monarca Abissal, reforce sua Armadura e traga Poções antes de atravessar a ponte sul.',
      },
    ],
  },
  city_gate_guard_e: {
    id: 'city_gate_guard_e',
    name: 'Sargento Artur',
    role: 'Guarda do Portão Leste',
    accentColor: '#60a5fa',
    greeting: [
      'Saudações! Fazia tempo que não víamos alguém chegar inteiro vindo do norte da Cidadela.',
      'Siga pela avenida central para encontrar o mercado, a fonte da praça e o Santuário da Cidade.',
    ],
    topics: [
      {
        label: 'Onde fica o Santuário?',
        reply:
          'Continue reto para o norte depois da Fonte da Praça. Lá você pode ajustar seu ponto de retorno e comprar melhorias.',
      },
      {
        label: 'Sobre a patrulha',
        reply:
          'Meus colegas patrulham a avenida e a praça real dia e noite. Nenhum espectro atravessa nossa vigília.',
      },
    ],
  },
  city_blacksmith: {
    id: 'city_blacksmith',
    name: 'Mestre Torin',
    role: 'Ferreiro da Forja',
    accentColor: '#f59e0b',
    greeting: [
      'CLANG! Ah, bem-vindo à minha forja! O aço bom precisa de fogo forte e paciência.',
      'Se quiser deixar seus golpes mais pesados ou sua armadura mais firme, posso ajudar a ajustar seu equipamento.',
    ],
    topics: [
      {
        label: 'O que forja aqui?',
        reply:
          'Lâminas temperadas, elmos da guarda real e reforços rúnicos. Tudo que segura um golpe de Colosso Carmesim!',
      },
      {
        label: 'Qual melhoria recomenda?',
        reply:
          'Para quem encara chefes, Poder Arcano e Armadura fazem toda a diferença entre voltar vitorioso ou cair no caminho.',
      },
    ],
    service: {
      kind: 'open_upgrades',
      buttonLabel: 'Ver Melhorias de Combate',
      goldCost: 0,
      healAmount: 0,
    },
  },
  city_baker: {
    id: 'city_baker',
    name: 'Padeira Amélia',
    role: 'Padaria do Sol',
    accentColor: '#fbbf24',
    greeting: [
      'Sente esse cheirinho? Acabei de tirar uma fornada de pães dourados com manteiga e ervas!',
      'Ninguém luta bem de estômago vazio. Se estiver ferido da estrada, sirva-se de uma fatia quentinha.',
    ],
    topics: [
      {
        label: 'Qual o segredo da receita?',
        reply:
          'Trigo colhido nos campos seguros do oeste e água cristalina da fonte da praça — dá energia na hora!',
      },
      {
        label: 'Sobre os moradores',
        reply:
          'Todo mundo passa por aqui de manhã: o mensageiro, o ferreiro e até o aprendiz do arquimago quando foge dos estudos.',
      },
    ],
    service: {
      kind: 'heal_snack',
      buttonLabel: 'Provar Pão Quentinho (+45 Vida · Energia 60s · Grátis)',
      goldCost: 0,
      healAmount: 45,
    },
  },
  city_innkeeper: {
    id: 'city_innkeeper',
    name: 'Estalajadeiro Brás',
    role: 'Taverna do Javali Dourado',
    accentColor: '#fb923c',
    greeting: [
      'Entre, sente-se perto da lareira! Canecas cheias e descanso garantido na Taverna do Javali Dourado.',
      'Posso preparar uma refeição completa que restaura sua vida e concede Vigor da Taverna (+15% Dano e +12% Velocidade por 90s).',
    ],
    topics: [
      {
        label: 'Novidades dos viajantes',
        reply:
          'Dizem que os cristais arcanos da Cidadela estão cada vez mais valiosos nas bancas do mercado central.',
      },
      {
        label: 'Sobre a taverna',
        reply:
          'Minha hidromel de mel silvestre cura o cansaço e fortalece seus golpes depois de enfrentar o Senhor de Obsidiana!',
      },
    ],
    service: {
      kind: 'heal_paid',
      buttonLabel: 'Banquete & Descanso (Vida 100% + Vigor 90s · 10 Ouro)',
      goldCost: 10,
      healAmount: 0,
    },
  },
  city_artisan: {
    id: 'city_artisan',
    name: 'Artesão Caio',
    role: 'Oficina de Engenhocas',
    accentColor: '#2dd4bf',
    greeting: [
      'Cuidado onde pisa — há engrenagens de latão e runas de precisão por toda a bancada!',
      'Estudo formas de tornar a coleta de espólios mais rápida e ampliar sua capacidade de carga.',
    ],
    topics: [
      {
        label: 'Como ampliar a mochila?',
        reply:
          'Com costura reforçada e bolsas dimensionais! A melhoria Mochila aumenta quantos drops você carrega por viagem.',
      },
      {
        label: 'Sobre o Magnetismo',
        reply:
          'Ajustei pequenos ímãs arcanos que puxam essências e núcleos direto para sua bolsa sem você perder tempo.',
      },
    ],
    service: {
      kind: 'open_upgrades',
      buttonLabel: 'Abrir Painel de Melhorias',
      goldCost: 0,
      healAmount: 0,
    },
  },
  city_stall_fruit_vendor: {
    id: 'city_stall_fruit_vendor',
    name: 'Mercadora Rosa',
    role: 'Barraca de Frutas & Comércio',
    accentColor: '#f87171',
    greeting: [
      'Frutas frescas, maçãs doces e bom negócio na certa! Também compro drops das suas expedições.',
      'Se sua mochila estiver pesada de essências e cristais, posso avaliar e pagar na hora em ouro!',
    ],
    topics: [
      {
        label: 'Como funciona a venda?',
        reply:
          'Pago exatamente o valor de mercado com seus bônus de Ganância aplicados, igualzinho ao Santuário!',
      },
      {
        label: 'Movimento da praça',
        reply:
          'Desde que a água cristalina voltou a jorrar na fonte ao lado, a feira fica animada o dia inteiro.',
      },
    ],
    service: {
      kind: 'sell_drops',
      buttonLabel: 'Vender Drops da Mochila',
      goldCost: 0,
      healAmount: 0,
    },
  },
  city_stall_potion_vendor: {
    id: 'city_stall_potion_vendor',
    name: 'Boticário Teo',
    role: 'Barraca de Poções',
    accentColor: '#38bdf8',
    greeting: [
      'Frascos brilhantes, tônicos revigorantes e elixires recém-destilados! Veja como brilha esse azul!',
      'Tenho um tônico especial que restaura toda a sua vitalidade e acelera a recarga das suas magias.',
    ],
    topics: [
      {
        label: 'O que tem no elixir?',
        reply:
          'Extrato de musgo luminoso, água pura da fonte e uma pitada de pó de quartzo estabilizado.',
      },
      {
        label: 'Sobre recarga mágica',
        reply:
          'Se usa feitiços elementais, invista também em Redução de Recarga para conjurar muito mais vezes.',
      },
    ],
    service: {
      kind: 'heal_arcane',
      buttonLabel: 'Tônico Arcano (Vida 100% + Recargas + Foco 90s · 15 Ouro)',
      goldCost: 15,
      healAmount: 0,
    },
  },
  city_stall_fabric_vendor: {
    id: 'city_stall_fabric_vendor',
    name: 'Tecelã Safira',
    role: 'Barraca de Tecidos & Mantos',
    accentColor: '#c084fc',
    greeting: [
      'Sedas encantadas, mantos resistentes e fios dourados! Qualidade digna da nobreza da Cidade Humana.',
      'Também aceito cristais e essências como troca por bolsas de ouro bem polidas.',
    ],
    topics: [
      {
        label: 'De onde vêm as cores?',
        reply:
          'Tingimos com ervas da Clara e minerais trazidos das Ruínas antes da corrupção se espalhar.',
      },
      {
        label: 'Sobre os mantos de mago',
        reply:
          'Tecido leve ajuda na Agilidade e evita que projéteis inimigos rasguem suas vestes com facilidade.',
      },
    ],
    service: {
      kind: 'sell_drops',
      buttonLabel: 'Negociar Drops por Ouro',
      goldCost: 0,
      healAmount: 0,
    },
  },
  city_stall_weapon_vendor: {
    id: 'city_stall_weapon_vendor',
    name: 'Armeiro Dário',
    role: 'Barraca de Armas & Espólios',
    accentColor: '#ef4444',
    greeting: [
      'Espadas, martelos e cristais de combate! Quem vem da Cidadela sempre traz material de primeira.',
      'Quer transformar os espólios da mochila em ouro vivo para fortalecer seu arsenal?',
    ],
    topics: [
      {
        label: 'Quais drops valem mais?',
        reply:
          'Núcleos Arcanos da Cidadela valem muito mais do que Essências da Clareira. Vale cada risco!',
      },
      {
        label: 'Sobre golpes críticos',
        reply:
          'Equilibrar Precisão com Dano Crítico faz até inimigos blindados caírem em poucos segundos.',
      },
    ],
    service: {
      kind: 'sell_drops',
      buttonLabel: 'Vender Espólios da Mochila',
      goldCost: 0,
      healAmount: 0,
    },
  },
  city_alchemist_master: {
    id: 'city_alchemist_master',
    name: 'Mestra Lyra',
    role: 'Laboratório de Alquimia',
    accentColor: '#34d399',
    greeting: [
      'Shhh... observe a destilação! Mais duas gotas de éter e o catalisador estabiliza perfeitamente.',
      'Posso aplicar meu Elixir Arcano Supremo para restaurar sua vida por completo e zerar suas recargas.',
    ],
    topics: [
      {
        label: 'Estudos sobre a Cidadela',
        reply:
          'Os monstros abissais concentram energia instável. Quando derrotados, deixam núcleos ótimos para alquimia.',
      },
      {
        label: 'Sobre dano elemental',
        reply:
          'Fogo causa dano contínuo e Gelo desacelera; combinar habilidades cria aberturas letais.',
      },
    ],
    service: {
      kind: 'heal_arcane',
      buttonLabel: 'Elixir Arcano (Vida 100% + Recargas + Foco 90s · 15 Ouro)',
      goldCost: 15,
      healAmount: 0,
    },
  },
  city_market_hall_clerk: {
    id: 'city_market_hall_clerk',
    name: 'Escrivão Mateus',
    role: 'Casa de Comércio Central',
    accentColor: '#fbbf24',
    greeting: [
      'Livros contábeis em dia, balanças calibradas! Bem-vindo ao salão oficial de trocas da cidade.',
      'Traga quantos drops quiser — registro tudo e entrego seu ouro na mesma hora.',
    ],
    topics: [
      {
        label: 'Como funciona o câmbio?',
        reply:
          'Calculamos o valor base de cada fragmento e somamos seus multiplicadores de Ganância e Reciclagem.',
      },
      {
        label: 'Movimento do porto e rotas',
        reply:
          'As rotas comerciais para leste dependiam da queda do Monarca Abissal. Seu esforço reabriu o comércio!',
      },
    ],
    service: {
      kind: 'sell_drops',
      buttonLabel: 'Vender Drops no Balcão',
      goldCost: 0,
      healAmount: 0,
    },
  },
  city_herbalist_keeper: {
    id: 'city_herbalist_keeper',
    name: 'Herborista Clara',
    role: 'Jardim das Ervas',
    accentColor: '#4ade80',
    greeting: [
      'As folhas de menta-arcana estão viçosas hoje! Sinta como o ar aqui perto da estufa é refrescante.',
      'Deixe-me preparar uma infusão curativa natural — não custa nada para os protetores da cidade.',
    ],
    topics: [
      {
        label: 'De onde vêm essas plantas?',
        reply:
          'Cultivo mudas trazidas da Clareira antes da névoa roxa se espalhar pelas Ruínas.',
      },
      {
        label: 'Conselho de sobrevivência',
        reply:
          'Regeneração contínua combinada com Vitalidade poupa muito ouro e evita retornos apressados.',
      },
    ],
    service: {
      kind: 'heal_free',
      buttonLabel: 'Tomar Infusão Curativa (Vida 100% + Proteção 75s · Grátis)',
      goldCost: 0,
      healAmount: 0,
    },
  },
  city_librarian: {
    id: 'city_librarian',
    name: 'Arquivista Helena',
    role: 'Grande Biblioteca',
    accentColor: '#60a5fa',
    greeting: [
      'Bem-vindo aos arquivos reais. Cada tomo aqui guarda séculos de história sobre a Clareira e as Ruínas.',
      'Estudar nossos manuscritos ajuda a aperfeiçoar atributos e técnicas de combate.',
    ],
    topics: [
      {
        label: 'O que dizem os registros?',
        reply:
          'A Cidade Humana foi erguida como último bastião quando o Monarca Abissal selou as passagens antigas.',
      },
      {
        label: 'Sobre o Santuário da Cidade',
        reply:
          'O cristal azul ao norte da praça é gêmeo do Altar da Clareira — ambos respondem ao seu chamado de Retorno.',
      },
    ],
    service: {
      kind: 'open_upgrades',
      buttonLabel: 'Consultar Melhorias Arcanas',
      goldCost: 0,
      healAmount: 0,
    },
  },
  city_archmage: {
    id: 'city_archmage',
    name: 'Arquimago Ignis',
    role: 'Torre do Arquimago',
    accentColor: '#38bdf8',
    greeting: [
      'As linhas de mana convergem sobre esta praça! Sinto uma centelha incomum vibrando em você.',
      'Todos os heróis da aliança — seja mago, vampira ou guerreiro — podem despertar 4 habilidades ativas no Altar ou Santuário.',
    ],
    topics: [
      {
        label: 'Segredo das 4 habilidades',
        reply:
          'Cada técnica resolve um perigo: explosões em área, golpes perfurantes com lentidão, varridas de recuo e chuvas de impacto!',
      },
      {
        label: 'Sobre a energia da cidade',
        reply:
          'A fonte central e o Santuário formam um circuito arcano que impede criaturas abissais de invadirem as muralhas.',
      },
    ],
    service: {
      kind: 'open_skills',
      buttonLabel: 'Ver Grimório de Habilidades',
      goldCost: 0,
      healAmount: 0,
    },
  },
  city_temple_priestess: {
    id: 'city_temple_priestess',
    name: 'Sacerdotisa Aurora',
    role: 'Templo da Luz',
    accentColor: '#fbbf24',
    greeting: [
      'Que a luz serena do templo acalme suas feridas e renove sua coragem, nobre guardião.',
      'Sempre que retornar ferido das batalhas, aproxime-se deste altar para receber minha bênção gratuita e Proteção Serena (-15% dano recebido por 75s).',
    ],
    topics: [
      {
        label: 'Sobre a bênção do Templo',
        reply:
          'Nossa chama sagrada restaura por inteiro o vigor de quem defende os inocentes da Cidade Humana.',
      },
      {
        label: 'Oração pelos patrulheiros',
        reply:
          'Lira, Vesper e Kael mantêm postos avançados lá fora; leve a eles a força de nossa cidade.',
      },
    ],
    service: {
      kind: 'heal_free',
      buttonLabel: 'Receber Bênção (Vida 100% + Proteção 75s · Grátis)',
      goldCost: 0,
      healAmount: 0,
    },
  },
  city_guild_captain: {
    id: 'city_guild_captain',
    name: 'Comandante Garrick',
    role: 'Salão da Guilda',
    accentColor: '#f87171',
    greeting: [
      'Em sentido, aventureiro! O Salão da Guilda reconhece quem derrubou os chefes até aqui.',
      'Mantenha seus atributos no máximo — a verdadeira força vem da constância em cada melhoria.',
    ],
    topics: [
      {
        label: 'Táticas da Guilda',
        reply:
          'Nunca fique cercado sem rota de fuga. Use Impulso e Velocidade de Ataque para ditar o ritmo da luta.',
      },
      {
        label: 'Próximos passos',
        reply:
          'Conclua as missões extras nas Zonas 1, 2 e 3 com os sentinelas para acumular fortunas em ouro.',
      },
    ],
    service: {
      kind: 'open_upgrades',
      buttonLabel: 'Aprimorar Atributos na Guilda',
      goldCost: 0,
      healAmount: 0,
    },
  },
  city_fountain_chat_a: {
    id: 'city_fountain_chat_a',
    name: 'Cidadã Júlia',
    role: 'Moradora da Praça',
    accentColor: '#38bdf8',
    greeting: [
      'Adoro ficar aqui ouvindo o som da água caindo na fonte! É o lugar mais tranquilo de todo o reino.',
      'Dizem que quem joga uma moedinha nas águas da fonte atrai boa sorte e um pouco de alívio nas feridas!',
    ],
    topics: [
      {
        label: 'A água é encantada?',
        reply:
          'O Arquimago Ignis abençoou a nascente da fonte com magia pura de água. Ela brilha até à noite!',
      },
      {
        label: 'Conversando com Henrique',
        reply:
          'Estávamos comentando como a cidade ficou muito mais viva agora que a ponte do sul foi liberada.',
      },
    ],
    service: {
      kind: 'fountain_wish',
      buttonLabel: 'Jogar Moeda (+25 Vida + Sorte 120s · 5 Ouro)',
      goldCost: 5,
      healAmount: 25,
    },
  },
  city_fountain_chat_b: {
    id: 'city_fountain_chat_b',
    name: 'Nobre Henrique',
    role: 'Patrono da Praça',
    accentColor: '#a78bfa',
    greeting: [
      'Ah, o herói que rompeu a barreira abissal! A nobreza inteira comenta suas proezas.',
      'Nada como apreciar a nova fonte cristalina no coração do nosso mercado central.',
    ],
    topics: [
      {
        label: 'Sobre a arquitetura da cidade',
        reply:
          'Construímos a praça ao redor da fonte para que comerciantes, estudiosos e guardas se encontrassem em harmonia.',
      },
      {
        label: 'Tradição dos desejos',
        reply:
          'Jogue 5 moedas de ouro na bacia da fonte e faça um desejo antes de partir para sua próxima caçada!',
      },
    ],
    service: {
      kind: 'fountain_wish',
      buttonLabel: 'Fazer Desejo (+25 Vida + Sorte 120s · 5 Ouro)',
      goldCost: 5,
      healAmount: 25,
    },
  },

  // === NPCs CAMINHANTES (10) ===
  walk_avenue_patrol: {
    id: 'walk_avenue_patrol',
    name: 'Guarda Marcos',
    role: 'Patrulha da Avenida',
    accentColor: '#60a5fa',
    greeting: [
      'Tudo calmo pela avenida principal! Faço a ronda do portão até a entrada da Praça da Fonte.',
      'Se precisar descansar, o Templo e a Taverna estão de portas abertas.',
    ],
    topics: [
      {
        label: 'Alguma ocorrência hoje?',
        reply:
          'Apenas o pessoal do mercado disputando quem tem o pão mais fresco ou a poção mais brilhante!',
      },
      {
        label: 'Sobre o portão sul',
        reply:
          'Valen e Artur vigiam a ponte sem descanso. Pode circular pela cidade com tranquilidade.',
      },
    ],
  },
  walk_royal_square_patrol: {
    id: 'walk_royal_square_patrol',
    name: 'Guarda Renato',
    role: 'Guarda da Praça Real',
    accentColor: '#fbbf24',
    greeting: [
      'Vigilância constante na Praça Real! Protegemos a Biblioteca, a Torre do Arquimago, o Templo e a Guilda.',
      'Que honra cruzar caminho com o libertador das Zonas!',
    ],
    topics: [
      {
        label: 'O que há ao norte?',
        reply:
          'O Santuário da Cidade! Aproxime-se dele para marcar seu retorno direto aqui na cidade.',
      },
      {
        label: 'Sobre o Comandante Garrick',
        reply:
          'Garrick exige disciplina, mas tem enorme respeito por quem enfrenta os monstros da Cidadela.',
      },
    ],
  },
  walk_fountain_stroller: {
    id: 'walk_fountain_stroller',
    name: 'Passeadora Lúcia',
    role: 'Visitante da Fonte',
    accentColor: '#34d399',
    greeting: [
      'Gosto de dar a volta completa na fonte sentindo o frescor dos respingos de água!',
      'Já experimentou jogar uma moeda na fonte para pedir sorte?',
    ],
    topics: [
      {
        label: 'Por que passeia aqui?',
        reply:
          'A brisa fresca da água da fonte é o melhor remédio depois de fazer compras nas barracas!',
      },
      {
        label: 'Qual barraca indica?',
        reply:
          'As frutas da Rosa e os pães da Amélia são irresistíveis, e o Teo sempre tem poções novas.',
      },
    ],
    service: {
      kind: 'fountain_wish',
      buttonLabel: 'Jogar Moeda (+25 Vida + Sorte 120s · 5 Ouro)',
      goldCost: 5,
      healAmount: 25,
    },
  },
  walk_royal_courier: {
    id: 'walk_royal_courier',
    name: 'Mensageiro Rápido',
    role: 'Correio Real',
    accentColor: '#38bdf8',
    greeting: [
      'Com licença, com licença — despachos urgentes entre o Portão Sul e o Santuário Real!',
      'Mas sempre tenho meio minuto para cumprimentar quem tornou as estradas seguras.',
    ],
    topics: [
      {
        label: 'Que cartas carrega?',
        reply:
          'Relatórios da Biblioteca para o Arquimago e pedidos de suprimentos das barracas do mercado.',
      },
      {
        label: 'Como corre tão rápido?',
        reply:
          'Botas bem ajustadas e muita prática! Se quiser correr assim também, invista em Agilidade.',
      },
    ],
  },
  walk_market_merchant: {
    id: 'walk_market_merchant',
    name: 'Feirante Bruno',
    role: 'Mercador Itinerante',
    accentColor: '#fb923c',
    greeting: [
      'Circulo pelas barracas conferindo o estoque e comprando essências frescas de aventureiros!',
      'Se tiver drops sobrando na mochila, posso comprá-los agora mesmo.',
    ],
    topics: [
      {
        label: 'O mercado está aquecido?',
        reply:
          'Muito! Com a cidade segura, artesãos e alquimistas disputam cada Cristal Etéreo.',
      },
      {
        label: 'Dica de lucro',
        reply:
          'Suba o atributo Ganância no Santuário: cada drop vendido passa a render bem mais ouro.',
      },
    ],
    service: {
      kind: 'sell_drops',
      buttonLabel: 'Vender Drops da Mochila',
      goldCost: 0,
      healAmount: 0,
    },
  },
  walk_mage_apprentice: {
    id: 'walk_mage_apprentice',
    name: 'Aprendiz Lucas',
    role: 'Discípulo da Torre',
    accentColor: '#a855f7',
    greeting: [
      'Estou levando pergaminhos novos da Biblioteca até a Torre do Arquimago Ignis!',
      'Ouvi dizer que Biel domina quatro feitiços elementais diferentes — incrível!',
    ],
    topics: [
      {
        label: 'O que está estudando?',
        reply:
          'Estabilização de projéteis arcanos: como fazer uma esfera perfurar ou ricochetear entre inimigos.',
      },
      {
        label: 'Conselho arcano',
        reply:
          'Equipe suas 4 habilidades favoritas no Grimório para acessá-las rápido com as teclas 1 a 4!',
      },
    ],
    service: {
      kind: 'open_skills',
      buttonLabel: 'Abrir Grimório de Habilidades',
      goldCost: 0,
      healAmount: 0,
    },
  },
  walk_herbalist_gatherer: {
    id: 'walk_herbalist_gatherer',
    name: 'Coletora Íris',
    role: 'Aprendiz de Herborista',
    accentColor: '#2dd4bf',
    greeting: [
      'Levo mudas e frascos da estufa da Clara até a Taverna e o Boticário!',
      'O aroma das ervas mistura tão bem com a névoa fresca da fonte central.',
    ],
    topics: [
      {
        label: 'Para que servem as ervas?',
        reply:
          'Elas são a base das infusões curativas da Clara e dos tônicos que o Teo vende na praça.',
      },
      {
        label: 'Qual lugar prefere na cidade?',
        reply:
          'O jardim ao leste é bem sossegado, ótimo para respirar fundo depois de qualquer batalha.',
      },
    ],
  },
  walk_west_noble: {
    id: 'walk_west_noble',
    name: 'Dama Beatriz',
    role: 'Cronista da Nobreza',
    accentColor: '#fb7185',
    greeting: [
      'Saudações! Estou reunindo relatos dos moradores para registrar a era de ouro da Cidade Humana.',
      'Seu nome certamente merece um capítulo inteiro nessas crônicas!',
    ],
    topics: [
      {
        label: 'Como era antes da ponte?',
        reply:
          'Vivíamos apreensivos com o avanço da Cidadela Abissal. Hoje voltamos a caminhar em paz pelas ruas.',
      },
      {
        label: 'O que os cidadãos comentam?',
        reply:
          'Todos comentam como o Santuário e a fonte central dão vida e beleza à praça principal.',
      },
    ],
  },
  walk_astronomer: {
    id: 'walk_astronomer',
    name: 'Astrônomo Otávio',
    role: 'Observatório Real',
    accentColor: '#60a5fa',
    greeting: [
      'As constelações sobre a Cidade Humana finalmente alinharam-se em paz depois da queda do Monarca!',
      'Caminho entre o Observatório e o Templo comparando mapas celestes antigos.',
    ],
    topics: [
      {
        label: 'O que vê nos astros?',
        reply:
          'Os alinhamentos mostram grande fluxo mágico concentrado ao redor do Santuário do norte.',
      },
      {
        label: 'Sobre a Torre e Biblioteca',
        reply:
          'Helena e Ignis me ajudam a decifrar pergaminhos celestes que datam da fundação da Clareira.',
      },
    ],
  },
  walk_plaza_citizen: {
    id: 'walk_plaza_citizen',
    name: 'Feirante Sofia',
    role: 'Moradora da Feira',
    accentColor: '#fbbf24',
    greeting: [
      'Bom dia! Estou comparando preços entre as barracas de frutas, pães e tecidos da praça!',
      'A feira nunca esteve tão colorida e cheia de vida quanto hoje.',
    ],
    topics: [
      {
        label: 'Alguma recomendação?',
        reply:
          'Se estiver sem vida, a Sacerdotisa Aurora cura de graça lá no Templo ao noroeste!',
      },
      {
        label: 'Sobre a Fonte Central',
        reply:
          'O som das quedas d’água deixa qualquer passeio pelo mercado muito mais agradável.',
      },
    ],
  },
};

export function getCityNpcProfile(id: string): CityNpcProfile {
  return (
    CITY_NPC_PROFILES[id] ?? {
      id,
      name: 'Cidadão da Cidade',
      role: 'Morador da Cidade Humana',
      accentColor: '#60a5fa',
      greeting: [
        'Saudações, aventureiro! Que bom ver mais um aliado caminhando em segurança pela Cidade Humana.',
      ],
      topics: [
        {
          label: 'Sobre a cidade',
          reply:
            'Explore a praça da fonte, visite os comerciantes e fale com a Sacerdotisa se precisar recuperar forças.',
        },
        {
          label: 'Sobre o Santuário',
          reply:
            'Ao norte da praça está o Santuário da Cidade para aprimorar seus atributos.',
        },
      ],
    }
  );
}
