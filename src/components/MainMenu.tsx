import { useEffect, useState } from 'react';
import {
  Backpack,
  Coins,
  FlaskConical,
  FolderOpen,
  Gamepad2,
  Heart,
  RefreshCw,
  RotateCcw,
  Settings,
  Shield,
  Skull,
  Smartphone,
  Sparkles,
  Swords,
  User,
  Users,
  Wind,
  Zap,
  BookOpen,
  Monitor,
} from 'lucide-react';
import {
  BIEL_PASSIVE_META,
  BIEL_SKILL_ORDER,
  getHeroSkillMeta,
} from '../game/bielSkills';
import { CHARACTER_LIST, CHARACTERS } from '../game/characters';
import { ENEMY_CATALOG } from '../game/enemies';
import { ProPixelizerSettings } from '../game/proPixelizer';
import {
  CharacterId,
  EnemyKind,
  GameMode,
  PlatformKind,
  RoomSummary,
} from '../game/types';
import {
  ENEMIES_WITH_DEATH_ANIM,
  EnemyAnimMode,
  EnemyPreview3D,
} from './EnemyPreview3D';
import { HeroAnimMode, HeroPreview3D } from './HeroPreview3D';

interface MainMenuProps {
  detectedPlatform: PlatformKind;
  proPixelizer?: ProPixelizerSettings;
  onStartGame: (options: {
    mode: GameMode;
    character: CharacterId;
    playerName: string;
    roomCode: string;
  }) => void;
  onOpenLoadModal: () => void;
  onOpenSettings: () => void;
}

type MenuTab = 'jogar' | 'herois' | 'inimigos';

export function MainMenu({
  detectedPlatform,
  proPixelizer,
  onStartGame,
  onOpenLoadModal,
  onOpenSettings,
}: MainMenuProps) {
  const [activeTab, setActiveTab] = useState<MenuTab>('jogar');
  const [selectedHero, setSelectedHero] = useState<CharacterId>('biel');
  const [heroAnim, setHeroAnim] = useState<HeroAnimMode>('parado');
  const [selectedEnemy, setSelectedEnemy] = useState<EnemyKind>('SlimeMusgo');
  const [enemyAnim, setEnemyAnim] = useState<EnemyAnimMode>('parado');

  const [mode, setMode] = useState<GameMode>('solo');
  const [character, setCharacter] = useState<CharacterId>('biel');
  const [playerName, setPlayerName] = useState('Biel');
  const [customNameEdited, setCustomNameEdited] = useState(false);
  const [roomCode, setRoomCode] = useState('CLAREIRA-1');
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  const fetchRooms = async () => {
    setLoadingRooms(true);
    try {
      const res = await fetch('/api/rooms');
      if (res.ok) {
        const data = (await res.json()) as { rooms: RoomSummary[] };
        setRooms(data.rooms || []);
      }
    } catch {
      // Ignora erro de rede pontual
    } finally {
      setLoadingRooms(false);
    }
  };

  useEffect(() => {
    if (mode === 'crossplay' && activeTab === 'jogar') {
      void fetchRooms();
    }
  }, [mode, activeTab]);

  const handleSelectCharacter = (id: CharacterId) => {
    setCharacter(id);
    if (!customNameEdited) {
      setPlayerName(CHARACTERS[id].name);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartGame({
      mode,
      character,
      playerName: playerName.trim() || CHARACTERS[character].name,
      roomCode: roomCode.trim().toUpperCase() || 'CLAREIRA-1',
    });
  };

  const isMobile = detectedPlatform === 'mobile';
  const heroInfo = CHARACTERS[selectedHero];
  const enemyInfo =
    ENEMY_CATALOG.find((e) => e.kind === selectedEnemy) ?? ENEMY_CATALOG[0];
  const hasEnemyDeathAnim = ENEMIES_WITH_DEATH_ANIM.includes(enemyInfo.kind);

  return (
    <div className="absolute inset-0 z-30 flex items-start sm:items-center justify-center bg-slate-950/75 p-2 sm:p-5 overflow-y-auto">
      <div
        className={`w-full max-w-3xl rounded-2xl bg-slate-950/95 border border-slate-800 shadow-2xl my-auto max-h-full overflow-y-auto ${
          isMobile ? 'p-3' : 'p-4 sm:p-5'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1
              className={`font-display font-bold text-white text-balance ${
                isMobile ? 'text-lg' : 'text-xl sm:text-3xl'
              }`}
            >
              Crônicas Arcanas 3D
            </h1>
            <p className="mt-0.5 text-xs text-slate-300 flex items-center gap-2">
              {isMobile ? (
                <>
                  <Smartphone className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span>Celular · Modo paisagem e tela cheia automáticos</span>
                </>
              ) : (
                <>
                  <Monitor className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>PC · Crossplay compatível com celular</span>
                </>
              )}
            </p>
          </div>

          {/* Abas do Menu Inicial e Configurações */}
          <div className="flex items-center gap-2">
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab('jogar')}
                className={`min-h-[38px] px-2.5 sm:px-3 flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === 'jogar'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Gamepad2 className="w-3.5 h-3.5 shrink-0" />
                <span>Jogar</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('herois')}
                className={`min-h-[38px] px-2.5 sm:px-3 flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === 'herois'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Shield className="w-3.5 h-3.5 shrink-0" />
                <span>Heróis</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('inimigos')}
                className={`min-h-[38px] px-2.5 sm:px-3 flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === 'inimigos'
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Skull className="w-3.5 h-3.5 shrink-0" />
                <span>Inimigos</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Configurações"
              className="min-h-[46px] px-3 flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <Settings className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="hidden sm:inline">Configurações</span>
            </button>
          </div>
        </div>

        {activeTab === 'jogar' ? (
          <form onSubmit={handleSubmit}>
            {/* Seleção de Personagem */}
            <div className={isMobile ? 'mt-2' : 'mt-3'}>
              <div className="text-xs font-medium text-slate-300 mb-1.5">
                Escolha seu personagem
              </div>
              <div
                className={
                  isMobile
                    ? 'grid grid-cols-3 gap-1.5 max-h-44 overflow-y-auto pr-0.5'
                    : 'grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-56 overflow-y-auto pr-1'
                }
              >
                {CHARACTER_LIST.map((char) => {
                  const selected = character === char.id;
                  return (
                    <button
                      key={char.id}
                      type="button"
                      onClick={() => handleSelectCharacter(char.id)}
                      className={`text-left rounded-xl border transition-colors cursor-pointer ${
                        isMobile ? 'p-2' : 'p-2.5'
                      } ${
                        selected
                          ? 'bg-slate-900 border-sky-500 shadow-md'
                          : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="font-display text-xs sm:text-sm font-bold"
                          style={{ color: char.accentHex }}
                        >
                          {char.name}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {char.species} ·{' '}
                          {char.attackStyle === 'distancia'
                            ? 'Distância'
                            : 'Corpo a corpo'}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-slate-200">
                        {char.attackName}
                      </div>
                      {!isMobile && (
                        <div className="mt-0.5 text-[11px] text-slate-400 leading-snug">
                          {char.attackDescription}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Seletor de Modo: Solo, Crossplay Online ou Teste Dev */}
            <div className="mt-4 grid grid-cols-3 gap-1.5 sm:gap-2 p-1 rounded-xl bg-slate-900 border border-slate-800">
              <button
                type="button"
                onClick={() => setMode('solo')}
                className={`min-h-[44px] px-2 flex items-center justify-center gap-1.5 sm:gap-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  mode === 'solo'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <User className="w-4 h-4 shrink-0" />
                <span>Jogar Solo</span>
              </button>

              <button
                type="button"
                onClick={() => setMode('crossplay')}
                className={`min-h-[44px] px-2 flex items-center justify-center gap-1.5 sm:gap-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  mode === 'crossplay'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>Crossplay Online</span>
              </button>

              <button
                type="button"
                onClick={() => setMode('devtest')}
                className={`min-h-[44px] px-2 flex items-center justify-center gap-1.5 sm:gap-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  mode === 'devtest'
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <FlaskConical className="w-4 h-4 shrink-0" />
                <span>Teste Dev</span>
              </button>
            </div>

            {mode === 'devtest' && (
              <div className="mt-3 rounded-xl bg-amber-950/35 border border-amber-500/35 px-3.5 py-2.5 text-xs text-amber-100 leading-relaxed">
                <span className="font-semibold text-amber-300">
                  Espaço Teste Dev:
                </span>{' '}
                todos os mapas liberados, todos os inimigos enfileirados em seus
                respectivos mapas, teleporte rápido entre áreas, ouro para testes
                e controle da IA/fila.
              </div>
            )}

            {/* Configurações de Crossplay */}
            {mode === 'crossplay' && (
              <div className="mt-4 space-y-3 pt-3 border-t border-slate-800/80">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-300">
                      Nome do jogador
                    </span>
                    <input
                      type="text"
                      maxLength={16}
                      value={playerName}
                      onChange={(e) => {
                        setCustomNameEdited(true);
                        setPlayerName(e.target.value);
                      }}
                      placeholder={CHARACTERS[character].name}
                      className="mt-1 w-full min-h-[44px] rounded-lg bg-slate-900 border border-slate-700 px-3 text-sm text-white focus:outline-none focus:border-sky-500"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-medium text-slate-300">
                      Código da sala
                    </span>
                    <input
                      type="text"
                      maxLength={14}
                      value={roomCode}
                      onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                      placeholder="CLAREIRA-1"
                      className="mt-1 w-full min-h-[44px] rounded-lg bg-slate-900 border border-slate-700 px-3 text-sm font-mono-num uppercase text-white focus:outline-none focus:border-sky-500"
                    />
                  </label>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                    <span>Salas ativas (PC e Celular)</span>
                    <button
                      type="button"
                      onClick={() => void fetchRooms()}
                      className="flex items-center gap-1 text-sky-400 hover:text-sky-300 cursor-pointer py-1 px-1.5"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${loadingRooms ? 'animate-spin' : ''}`}
                      />
                      Atualizar
                    </button>
                  </div>

                  {rooms.length === 0 ? (
                    <div className="rounded-lg bg-slate-900/70 border border-slate-800 px-3 py-2 text-xs text-slate-400">
                      Nenhuma sala aberta no momento. Digite um código acima para
                      criar a sua.
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-24 overflow-y-auto">
                      {rooms.map((r) => (
                        <button
                          key={r.code}
                          type="button"
                          onClick={() => setRoomCode(r.code)}
                          className="w-full min-h-[40px] flex items-center justify-between rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 px-3 text-xs text-slate-200 cursor-pointer transition-colors"
                        >
                          <span className="font-mono-num font-semibold text-white">
                            {r.code}
                          </span>
                          <span className="text-slate-400">
                            {r.players} jogador{r.players > 1 ? 'es' : ''}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-slate-800/80 text-xs text-slate-400">
              {detectedPlatform === 'mobile'
                ? 'Celular: Joystick à esquerda · Atacar à direita · Seta dourada aponta ao Altar'
                : 'PC: WASD Mover · Clique/Espaço Atacar · E Interagir · R Retorno · Seta aponta ao Altar'}
            </div>

            <div className="mt-4 flex flex-col sm:flex-row gap-2">
              <button
                type="submit"
                className={`flex-1 min-h-[48px] rounded-xl text-white text-sm font-semibold transition-colors cursor-pointer ${
                  mode === 'devtest'
                    ? 'bg-amber-600 hover:bg-amber-500'
                    : 'bg-sky-600 hover:bg-sky-500'
                }`}
              >
                {mode === 'solo'
                  ? `Jogar com ${CHARACTERS[character].name}`
                  : mode === 'crossplay'
                    ? `Entrar no Crossplay como ${CHARACTERS[character].name}`
                    : `Entrar no Teste Dev como ${CHARACTERS[character].name}`}
              </button>

              <button
                type="button"
                onClick={onOpenLoadModal}
                className="min-h-[48px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-100 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
              >
                <FolderOpen className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Carregar Jogo</span>
              </button>
            </div>
          </form>
        ) : activeTab === 'herois' ? (
          /* Aba de Heróis: Vitrine 3D dos Personagens Jogáveis */
          <div className={isMobile ? 'mt-2.5' : 'mt-4'}>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-44 overflow-y-auto pr-0.5">
              {CHARACTER_LIST.map((hero) => {
                const active = hero.id === selectedHero;
                return (
                  <button
                    key={hero.id}
                    type="button"
                    onClick={() => {
                      setSelectedHero(hero.id);
                      setHeroAnim('parado');
                    }}
                    className={`text-left rounded-xl border transition-colors cursor-pointer ${
                      isMobile ? 'p-2' : 'p-2.5'
                    } ${
                      active
                        ? 'bg-slate-900 border-emerald-500 shadow-md'
                        : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="font-display text-xs font-bold truncate"
                        style={{ color: hero.accentHex }}
                      >
                        {hero.name}
                      </span>
                      <span className="text-[10px] font-medium text-slate-300 bg-slate-800 px-1.5 py-0.5 rounded shrink-0">
                        {hero.species}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-400 truncate">
                      {hero.role}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Painel Principal: Modelo 3D do Herói + Ficha Completa */}
            <div
              className={`mt-3 grid gap-3 ${
                isMobile ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-[260px_1fr]'
              }`}
            >
              <div className={isMobile ? 'h-[235px]' : 'h-[285px] sm:h-[320px]'}>
                <HeroPreview3D
                  character={heroInfo.id}
                  animMode={heroAnim}
                  proPixelizer={proPixelizer}
                />
              </div>

              <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3 flex flex-col justify-between gap-2.5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div>
                      <h2
                        className="font-display text-base sm:text-lg font-bold leading-tight"
                        style={{ color: heroInfo.accentHex }}
                      >
                        {heroInfo.name}
                      </h2>
                      <div className="text-[11px] text-slate-300">
                        {heroInfo.role} · {heroInfo.species}
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-200 bg-slate-800/90 px-2 py-0.5 rounded">
                      {heroInfo.attackStyle === 'distancia'
                        ? 'Ataque à distância'
                        : 'Corpo a corpo'}
                    </span>
                  </div>

                  {/* Atributos base numéricos */}
                  <div className="mt-2.5 grid grid-cols-5 gap-1.5">
                    <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2 py-1.5">
                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <Heart className="w-3 h-3 text-rose-400 shrink-0" />
                        <span>Vida</span>
                      </div>
                      <div className="mt-0.5 font-mono-num text-xs sm:text-sm font-bold text-white">
                        {heroInfo.baseHp}
                      </div>
                    </div>

                    <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2 py-1.5">
                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <Swords className="w-3 h-3 text-amber-400 shrink-0" />
                        <span>Dano</span>
                      </div>
                      <div className="mt-0.5 font-mono-num text-xs sm:text-sm font-bold text-white">
                        {heroInfo.baseDamage}
                      </div>
                    </div>

                    <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2 py-1.5">
                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <Zap className="w-3 h-3 text-emerald-400 shrink-0" />
                        <span>Cadência</span>
                      </div>
                      <div className="mt-0.5 font-mono-num text-xs sm:text-sm font-bold text-white">
                        {heroInfo.baseFireRate.toFixed(1)}/s
                      </div>
                    </div>

                    <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2 py-1.5">
                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <Wind className="w-3 h-3 text-sky-400 shrink-0" />
                        <span>Veloc.</span>
                      </div>
                      <div className="mt-0.5 font-mono-num text-xs sm:text-sm font-bold text-white">
                        {heroInfo.baseSpeed.toFixed(1)}
                      </div>
                    </div>

                    <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2 py-1.5">
                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <Backpack className="w-3 h-3 text-indigo-400 shrink-0" />
                        <span>Mochila</span>
                      </div>
                      <div className="mt-0.5 font-mono-num text-xs sm:text-sm font-bold text-white">
                        {heroInfo.baseCarry}
                      </div>
                    </div>
                  </div>

                  {/* Ataque básico */}
                  <div className="mt-2.5 rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                      <Sparkles className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span>{heroInfo.attackName}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-300 leading-snug">
                      {heroInfo.attackDescription}
                    </p>
                  </div>

                  {/* Habilidades */}
                  <div className="mt-2 rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-2">
                    <div className="text-[11px] font-semibold text-slate-200 mb-1.5">
                      Habilidades
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="inline-flex items-center gap-1.5 font-medium text-amber-300">
                          <RotateCcw className="w-3 h-3 shrink-0" />
                          Retorno (R)
                        </span>
                        <span className="text-slate-400 text-right truncate">
                          Teleporta ao Altar ou Santuário ativo
                        </span>
                      </div>
                      {heroInfo.id === 'biel' && (
                        <>
                          <div className="mt-1.5 rounded-md bg-slate-900/90 border border-violet-500/35 px-2 py-1.5">
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="inline-flex items-center gap-1 font-semibold text-violet-300">
                                <BookOpen className="w-3 h-3 shrink-0" />
                                {BIEL_PASSIVE_META.name}
                              </span>
                              <span className="text-[10px] font-medium text-emerald-300 shrink-0">
                                {BIEL_PASSIVE_META.badge}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[10px] text-slate-300 leading-snug">
                              {BIEL_PASSIVE_META.summary}
                            </p>
                            <div className="mt-1 grid grid-cols-1 sm:grid-cols-2 gap-1 text-[10px]">
                              {BIEL_PASSIVE_META.correlations.map((cor) => (
                                <div
                                  key={cor.id}
                                  className="rounded bg-slate-950/80 border border-slate-800 px-1.5 py-1"
                                >
                                  <span
                                    className="font-semibold"
                                    style={{ color: cor.accentColor }}
                                  >
                                    {cor.name}
                                  </span>{' '}
                                  <span className="text-slate-400">
                                    ({cor.combo})
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {BIEL_SKILL_ORDER.map((skillId) => {
                            const sk = getHeroSkillMeta('biel', skillId);
                            return (
                              <div
                                key={skillId}
                                className="flex items-center justify-between gap-2 text-[11px]"
                              >
                                <span
                                  className="font-semibold shrink-0"
                                  style={{ color: sk.accentColor }}
                                >
                                  {sk.hotkey} · {sk.name}
                                </span>
                                <span className="font-mono-num text-[10px] text-slate-400 shrink-0">
                                  Recarga {sk.cooldown.toFixed(1)}s
                                </span>
                              </div>
                            );
                          })}
                        </>
                      )}
                    </div>
                  </div>
                  {/* Seletor de Animações */}
                  <div className="mt-2 rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-200">
                      Animações
                    </span>
                    <div className="flex items-center gap-1">
                      {(
                        [
                          { id: 'parado', label: 'Parado' },
                          { id: 'movimento', label: 'Movimento' },
                          { id: 'ataque', label: 'Ataque' },
                          { id: 'morte', label: 'Morte' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setHeroAnim(opt.id)}
                          className={`min-h-[28px] px-2.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                            heroAnim === opt.id
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    handleSelectCharacter(heroInfo.id);
                    setActiveTab('jogar');
                  }}
                  className="w-full min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Selecionar {heroInfo.name} para Jogar
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Aba de Inimigos: Bestiário com Visualizador 3D + Atributos */
          <div className={isMobile ? 'mt-2.5' : 'mt-4'}>
            {/* Lista de seleção dos inimigos */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-36 sm:max-h-44 overflow-y-auto pr-1">
              {ENEMY_CATALOG.map((enemy) => {
                const active = enemy.kind === selectedEnemy;
                return (
                  <button
                    key={enemy.kind}
                    type="button"
                    onClick={() => {
                      setSelectedEnemy(enemy.kind);
                      setEnemyAnim('parado');
                    }}
                    className={`text-left rounded-xl border transition-colors cursor-pointer ${
                      isMobile ? 'p-2' : 'p-2.5'
                    } ${
                      active
                        ? 'bg-slate-900 border-amber-500 shadow-md'
                        : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="font-display text-xs font-bold truncate"
                        style={{ color: enemy.accentHex }}
                      >
                        {enemy.name}
                      </span>
                      <span
                        className={`text-[10px] font-semibold shrink-0 px-1.5 py-0.5 rounded ${
                          enemy.isBoss
                            ? 'bg-amber-950/90 text-amber-300 border border-amber-500/30'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {enemy.tierLabel}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-400">
                      {enemy.zoneLabel}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Painel Principal: Modelo 3D + Ficha Completa */}
            <div
              className={`mt-3 grid gap-3 ${
                isMobile ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-[260px_1fr]'
              }`}
            >
              <div className={isMobile ? 'h-[210px]' : 'h-[260px] sm:h-[290px]'}>
                <EnemyPreview3D
                  enemyKind={enemyInfo.kind}
                  isBoss={enemyInfo.isBoss}
                  animMode={enemyAnim}
                  proPixelizer={proPixelizer}
                />
              </div>

              <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <h2
                      className="font-display text-base sm:text-lg font-bold"
                      style={{ color: enemyInfo.accentHex }}
                    >
                      {enemyInfo.name}
                    </h2>
                    <span className="text-[11px] font-medium text-slate-300 bg-slate-800/90 px-2 py-0.5 rounded">
                      {enemyInfo.zoneLabel}
                    </span>
                  </div>

                  <p className="mt-1.5 text-xs text-slate-200 leading-relaxed">
                    {enemyInfo.description}
                  </p>

                  {/* Atributos numéricos */}
                  <div className="mt-3 grid grid-cols-3 gap-1.5">
                    <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-2">
                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <Heart className="w-3 h-3 text-rose-400 shrink-0" />
                        <span>Vida</span>
                      </div>
                      <div className="mt-0.5 font-mono-num text-sm font-bold text-white">
                        {enemyInfo.hp}
                      </div>
                    </div>

                    <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-2">
                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <Swords className="w-3 h-3 text-amber-400 shrink-0" />
                        <span>Dano</span>
                      </div>
                      <div className="mt-0.5 font-mono-num text-sm font-bold text-white">
                        {enemyInfo.damage}
                      </div>
                    </div>

                    <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-2">
                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <Wind className="w-3 h-3 text-sky-400 shrink-0" />
                        <span>Velocidade</span>
                      </div>
                      <div className="mt-0.5 font-mono-num text-sm font-bold text-white">
                        {enemyInfo.speed.toFixed(2)}
                      </div>
                    </div>
                  </div>

                  {/* Recompensa / Drop */}
                  <div className="mt-2 rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs text-slate-300">
                      <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>Recompensa:</span>
                    </div>
                    <span className="text-xs font-semibold text-amber-300 text-right">
                      {enemyInfo.dropSummary}
                    </span>
                  </div>

                  {/* Seletor de Animações */}
                  <div className="mt-2 rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-200">
                      Animações
                    </span>
                    <div className="flex flex-wrap items-center gap-1">
                      {(
                        [
                          { id: 'parado', label: 'Parado' },
                          { id: 'movimento', label: 'Movimento' },
                          { id: 'ataque', label: 'Ataque' },
                          ...(hasEnemyDeathAnim
                            ? [{ id: 'morte', label: 'Morte' } as const]
                            : []),
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setEnemyAnim(opt.id)}
                          className={`min-h-[28px] px-2.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                            enemyAnim === opt.id
                              ? 'bg-amber-600 text-white'
                              : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-2.5 pt-2 border-t border-slate-800/80 text-[11px] text-slate-300 leading-snug">
                  <span className="font-semibold text-sky-400">Dica: </span>
                  {enemyInfo.behaviorTip}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
