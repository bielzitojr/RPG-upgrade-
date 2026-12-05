import { useCallback, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Anchor,
  ArrowRight,
  Backpack,
  Bomb,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CircleDot,
  Clock,
  Coins,
  Compass,
  Crosshair,
  DoorOpen,
  Droplet,
  Eye,
  FastForward,
  Feather,
  Flame,
  FlaskConical,
  Gauge,
  Ghost,
  Hammer,
  Heart,
  HeartPulse,
  Home,
  Hourglass,
  Layers,
  Lock,
  Magnet,
  MapPin,
  Maximize2,
  MessageSquare,
  Moon,
  Mountain,
  MoveUpRight,
  Orbit,
  Radio,
  Recycle,
  RefreshCw,
  Repeat,
  RotateCcw,
  Save,
  ScrollText,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Skull,
  Snowflake,
  Sparkles,
  Sprout,
  Sun,
  Timer,
  Users,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { DialoguePortrait3D } from './components/DialoguePortrait3D';
import { MainMenu } from './components/MainMenu';
import { MobileControls } from './components/MobileControls';
import { SaveLoadModal } from './components/SaveLoadModal';
import { SettingsModal } from './components/SettingsModal';
import { onFirebaseAuthChange } from './firebase';
import { soundEngine } from './game/audio';
import {
  BIEL_PASSIVE_META,
  BIEL_SKILL_META,
  BIEL_SKILL_ORDER,
  FRANCIS_PASSIVE_META,
  MARTINS_PASSIVE_META,
  TAIGA_PASSIVE_META,
  MAX_EQUIPPED_SKILLS,
  createInitialBielSkillCooldowns,
  getEffectiveHeroSkillMeta,
} from './game/bielSkills';
import { BielSceneController } from './game/BielScene';
import { CHARACTERS, CHARACTER_LIST } from './game/characters';
import { getCityNpcProfile } from './game/cityNpcInteractions';
import {
  detectPlatform,
  enterMobileFullscreenAndLandscape,
  isPortraitViewport,
} from './game/platform';
import { DEFAULT_PRO_PIXELIZER_SETTINGS } from './game/proPixelizer';
import {
  createInitialQuestMap,
  isZoneBossDefeated,
  NPC_DEFINITIONS,
  NPC_ORDER,
  resolveNpcQuestView,
} from './game/quests';
import {
  RETURN_SKILL_COOLDOWN,
  ZONE2_UNLOCK_COST,
  ZONE3_UNLOCK_COST,
  ZONE4_UNLOCK_COST,
} from './game/rustEngineBridge';
import {
  UPGRADE_CATEGORIES,
  UPGRADE_DEFINITIONS,
  buildUpgradeCosts,
  createInitialUpgrades,
  getUpgradeLevel,
} from './game/upgrades';
import { saveToSlot } from './game/saveStorage';
import {
  BielAnimationShowcaseId,
  BielSkillId,
  BielSkillRecastState,
  CharacterId,
  FrancisAnimationShowcaseId,
  GameMode,
  HudSnapshot,
  NpcId,
  PlatformKind,
  SavedGameSlot,
  UpgradeCategory,
  UpgradeKind,
  ZoneId,
} from './game/types';
import { getZoneLabel } from './game/forestZones';
import { DEFAULT_TIGER_TAIL_PHYSICS_CONFIG } from './game/tigerTailPhysics';
import {
  DEFAULT_SLIME_SOFT_BODY_CONFIG,
  SLIME_BODY_REGIONS,
  SlimeBodyRegionId,
  SlimeSoftBodyGlobalParams,
} from './game/slimeSoftBody';

interface ToastNotice {
  id: number;
  text: string;
  tone: 'info' | 'gold' | 'unlock' | 'warn';
}

const BIEL_DEV_SHOWCASE_GROUPS: Array<{
  title: string;
  items: Array<{ id: BielAnimationShowcaseId; label: string }>;
}> = [
  {
    title: 'Movimento & Combate',
    items: [
      { id: 'caminhar', label: 'Caminhar' },
      { id: 'correr', label: 'Correr' },
      { id: 'ataque', label: 'Ataque Básico' },
      { id: 'q_cast', label: 'Q · Semente' },
      { id: 'q_recarga', label: 'Reativar Q' },
      { id: 'w_portal1', label: 'W1 · Portal A' },
      { id: 'w_portal2', label: 'W2 · Portal B' },
      { id: 'w_atravessar', label: 'Atravessar W' },
      { id: 'e_cast', label: 'E · Relógio' },
      { id: 'e_recarga', label: 'Reativar E' },
      { id: 'r_completo', label: 'R · Axioma' },
    ],
  },
  {
    title: 'Estados Salvos',
    items: [
      { id: 'retorno', label: 'Retorno' },
      { id: 'dancar', label: 'Dançar' },
      { id: 'atordoado', label: 'Atordoado' },
      { id: 'enraizado', label: 'Enraizado' },
      { id: 'suprimido', label: 'Suprimido' },
      { id: 'morte', label: 'Morte' },
      { id: 'renascer', label: 'Renascer' },
    ],
  },
];

const FRANCIS_DEV_SHOWCASE_GROUPS: Array<{
  title: string;
  items: Array<{ id: FrancisAnimationShowcaseId; label: string }>;
}> = [
  {
    title: 'Francis · Movimento & Combate',
    items: [
      { id: 'caminhar', label: 'Caminhar' },
      { id: 'correr', label: 'Correr' },
      { id: 'ataque', label: 'Ataque Básico' },
      { id: 'q_impacto', label: 'Q · Impacto Sísmico' },
      { id: 'w_pele', label: 'W · Pele da Montanha' },
      { id: 'e_investida', label: 'E · Investida Tectônica' },
      { id: 'r_colosso', label: 'R · Despertar do Colosso' },
    ],
  },
  {
    title: 'Francis · Estados',
    items: [
      { id: 'retorno', label: 'Voltar p/ Base' },
      { id: 'dancar', label: 'Dançar' },
      { id: 'atordoado', label: 'Atordoado' },
      { id: 'enraizado', label: 'Enraizado' },
      { id: 'suprimido', label: 'Suprimido' },
      { id: 'morte', label: 'Morte' },
      { id: 'renascer', label: 'Renascer' },
    ],
  },
  {
    title: 'Colosso · Exclusivas',
    items: [
      { id: 'col_caminhar', label: 'Caminhar' },
      { id: 'col_correr', label: 'Correr' },
      { id: 'col_ataque', label: 'Ataque Básico' },
      { id: 'col_q', label: 'Q · Punho da Ruína' },
      { id: 'col_w', label: 'W · Fortaleza Viva' },
      { id: 'col_e', label: 'E · Passos da Montanha' },
      { id: 'col_atordoado', label: 'Atordoado' },
      { id: 'col_enraizado', label: 'Enraizado' },
      { id: 'col_suprimido', label: 'Suprimido' },
      { id: 'col_morte', label: 'Morte' },
    ],
  },
];

const INITIAL_UPGRADES = createInitialUpgrades();

const INITIAL_HUD: HudSnapshot = {
  character: 'biel',
  hp: 100,
  maxHp: 100,
  gold: 0,
  carriedDrops: [],
  maxCarry: 5,
  carryValue: 0,
  zone: 1,
  zone1BossDefeated: false,
  zone2BossDefeated: false,
  zone3BossDefeated: false,
  zone2Unlocked: false,
  zone2UnlockCost: ZONE2_UNLOCK_COST,
  zone3Unlocked: false,
  zone3UnlockCost: ZONE3_UNLOCK_COST,
  zone4Unlocked: false,
  zone4UnlockCost: ZONE4_UNLOCK_COST,
  activeBoss: null,
  nearAltar: true,
  nearCityAltar: false,
  nearBarrier: false,
  nearBarrier3: false,
  nearBarrier4: false,
  returnPoint: 'clareira',
  damage: 22,
  fireRate: 2.3,
  speed: 6.6,
  returnCooldown: 0,
  returnMaxCooldown: RETURN_SKILL_COOLDOWN,
  dashCooldown: 0,
  dashMaxCooldown: 3.6,
  bielSkillCooldowns: createInitialBielSkillCooldowns(),
  bielSkillMaxCooldowns: {
    bolaDeFogo: BIEL_SKILL_META.bolaDeFogo.cooldown,
    estacaDeGelo: BIEL_SKILL_META.estacaDeGelo.cooldown,
    laminaDeAgua: BIEL_SKILL_META.laminaDeAgua.cooldown,
    chuvaDePedras: BIEL_SKILL_META.chuvaDePedras.cooldown,
  },
  unlockedSkills: [],
  equippedSkills: [],
  upgrades: INITIAL_UPGRADES,
  totalKills: 0,
  upgradeCosts: buildUpgradeCosts(INITIAL_UPGRADES),
  mode: 'solo',
  connectedPlayers: [],
  quests: createInitialQuestMap(),
  nearNpc: null,
  nearCityNpc: null,
  nearDoor: null,
  activeInterior: null,
  nearSewerEntrance: false,
  activeSewer: null,
  nearChest: null,
  activeBuffs: [],
  dayNight: {
    timeOfDay: 0.4,
    clockText: '09:36',
    phaseLabel: 'Dia',
    isNight: false,
  },
  endgameUnlocked: false,
  endgameBossTier: 0,
  comboStep: 0,
};

function getBielRecastInfo(
  skill: BielSkillId,
  character: CharacterId,
  recast?: BielSkillRecastState,
): { active: boolean; label: string | null } {
  if (!recast) return { active: false, label: null };
  if (character === 'francis') {
    if (skill === 'chuvaDePedras' && recast.francisColossusActive) {
      return {
        active: true,
        label:
          recast.francisColossusRemaining !== undefined
            ? `Recolher ${recast.francisColossusRemaining.toFixed(1)}s`
            : 'Recolher R',
      };
    }
    return { active: false, label: null };
  }
  if (character === 'martins') {
    if (skill === 'bolaDeFogo' && (recast.martinsCapoeiraStep ?? 0) > 0) {
      return { active: true, label: 'Acelerar Q' };
    }
    if (skill === 'estacaDeGelo' && recast.martinsGuardCounterReady) {
      return { active: true, label: 'Contra-ataque!' };
    }
    return { active: false, label: null };
  }
  if (character === 'taiga') {
    if (!recast.taigaTigerForm) {
      if (skill === 'bolaDeFogo' && recast.taigaQRecastActive) {
        return {
          active: true,
          label:
            recast.taigaQRecastRemaining !== undefined
              ? `Reativar ${recast.taigaQRecastRemaining.toFixed(1)}s`
              : 'Reativar Q',
        };
      }
      if (skill === 'estacaDeGelo' && recast.taigaGuardActive) {
        return { active: true, label: 'Detonar W' };
      }
    }
    return { active: false, label: null };
  }
  if (character !== 'biel') return { active: false, label: null };
  if (skill === 'bolaDeFogo' && recast.seedActive) {
    return { active: true, label: 'Reativar Q' };
  }
  if (skill === 'estacaDeGelo' && recast.portalAwaitingB) {
    return { active: true, label: 'Portal B' };
  }
  if (skill === 'laminaDeAgua' && recast.temporalActive) {
    return {
      active: true,
      label:
        recast.temporalRemaining !== undefined
          ? `Voltar ${recast.temporalRemaining.toFixed(1)}s`
          : 'Voltar E',
    };
  }
  return { active: false, label: null };
}

function getBielSkillVisual(
  skill: BielSkillId,
  character?: CharacterId,
  taigaTigerForm?: boolean,
) {
  if (character === 'biel') {
    switch (skill) {
      case 'bolaDeFogo':
        return {
          icon: <Sprout className="w-4 h-4 text-emerald-400 shrink-0" />,
          boxClass: 'bg-emerald-500/15 border-emerald-500/40',
          btnClass: 'bg-emerald-600 hover:bg-emerald-500 text-white',
          hotkeyClass: 'text-emerald-300',
        };
      case 'estacaDeGelo':
        return {
          icon: <Orbit className="w-4 h-4 text-sky-400 shrink-0" />,
          boxClass: 'bg-sky-500/15 border-sky-500/40',
          btnClass: 'bg-sky-600 hover:bg-sky-500 text-white',
          hotkeyClass: 'text-sky-300',
        };
      case 'laminaDeAgua':
        return {
          icon: <Hourglass className="w-4 h-4 text-amber-400 shrink-0" />,
          boxClass: 'bg-amber-500/15 border-amber-500/40',
          btnClass: 'bg-amber-500 hover:bg-amber-400 text-slate-950',
          hotkeyClass: 'text-amber-300',
        };
      case 'chuvaDePedras':
        return {
          icon: <BookOpen className="w-4 h-4 text-violet-400 shrink-0" />,
          boxClass: 'bg-violet-500/15 border-violet-500/40',
          btnClass: 'bg-violet-600 hover:bg-violet-500 text-white',
          hotkeyClass: 'text-violet-300',
        };
    }
  }
  if (character === 'francis') {
    switch (skill) {
      case 'bolaDeFogo':
        return {
          icon: <Hammer className="w-4 h-4 text-amber-400 shrink-0" />,
          boxClass: 'bg-amber-500/15 border-amber-500/40',
          btnClass: 'bg-amber-600 hover:bg-amber-500 text-slate-950',
          hotkeyClass: 'text-amber-300',
        };
      case 'estacaDeGelo':
        return {
          icon: <Shield className="w-4 h-4 text-yellow-300 shrink-0" />,
          boxClass: 'bg-yellow-500/15 border-yellow-500/40',
          btnClass: 'bg-yellow-600 hover:bg-yellow-500 text-slate-950',
          hotkeyClass: 'text-yellow-300',
        };
      case 'laminaDeAgua':
        return {
          icon: <Wind className="w-4 h-4 text-orange-400 shrink-0" />,
          boxClass: 'bg-orange-500/15 border-orange-500/40',
          btnClass: 'bg-orange-600 hover:bg-orange-500 text-white',
          hotkeyClass: 'text-orange-300',
        };
      case 'chuvaDePedras':
        return {
          icon: <Mountain className="w-4 h-4 text-amber-300 shrink-0" />,
          boxClass: 'bg-amber-500/20 border-amber-400/50',
          btnClass: 'bg-amber-500 hover:bg-amber-400 text-slate-950',
          hotkeyClass: 'text-amber-300',
        };
    }
  }
  if (character === 'martins') {
    switch (skill) {
      case 'bolaDeFogo':
        return {
          icon: <Zap className="w-4 h-4 text-amber-400 shrink-0" />,
          boxClass: 'bg-amber-500/15 border-amber-500/40',
          btnClass: 'bg-amber-500 hover:bg-amber-400 text-slate-950',
          hotkeyClass: 'text-amber-300',
        };
      case 'estacaDeGelo':
        return {
          icon: <Shield className="w-4 h-4 text-yellow-300 shrink-0" />,
          boxClass: 'bg-yellow-500/15 border-yellow-500/40',
          btnClass: 'bg-yellow-500 hover:bg-yellow-400 text-slate-950',
          hotkeyClass: 'text-yellow-300',
        };
      case 'laminaDeAgua':
        return {
          icon: <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" />,
          boxClass: 'bg-emerald-500/15 border-emerald-500/40',
          btnClass: 'bg-emerald-500 hover:bg-emerald-400 text-slate-950',
          hotkeyClass: 'text-emerald-300',
        };
      case 'chuvaDePedras':
        return {
          icon: <Orbit className="w-4 h-4 text-amber-300 shrink-0" />,
          boxClass: 'bg-amber-500/20 border-amber-400/50',
          btnClass: 'bg-amber-500 hover:bg-amber-400 text-slate-950',
          hotkeyClass: 'text-amber-300',
        };
    }
  }
  if (character === 'taiga') {
    if (taigaTigerForm) {
      switch (skill) {
        case 'bolaDeFogo':
          return {
            icon: <Zap className="w-4 h-4 text-emerald-300 shrink-0" />,
            boxClass: 'bg-emerald-500/15 border-emerald-500/40',
            btnClass: 'bg-emerald-500 hover:bg-emerald-400 text-slate-950',
            hotkeyClass: 'text-emerald-300',
          };
        case 'estacaDeGelo':
          return {
            icon: <Sun className="w-4 h-4 text-yellow-300 shrink-0" />,
            boxClass: 'bg-yellow-500/15 border-yellow-500/40',
            btnClass: 'bg-yellow-500 hover:bg-yellow-400 text-slate-950',
            hotkeyClass: 'text-yellow-300',
          };
        case 'laminaDeAgua':
          return {
            icon: <Wind className="w-4 h-4 text-teal-300 shrink-0" />,
            boxClass: 'bg-teal-500/15 border-teal-500/40',
            btnClass: 'bg-teal-500 hover:bg-teal-400 text-slate-950',
            hotkeyClass: 'text-teal-300',
          };
        case 'chuvaDePedras':
          return {
            icon: <Crosshair className="w-4 h-4 text-rose-400 shrink-0" />,
            boxClass: 'bg-rose-500/20 border-rose-400/50',
            btnClass: 'bg-rose-600 hover:bg-rose-500 text-white',
            hotkeyClass: 'text-rose-300',
          };
      }
    }
    switch (skill) {
      case 'bolaDeFogo':
        return {
          icon: <Flame className="w-4 h-4 text-orange-400 shrink-0" />,
          boxClass: 'bg-orange-500/15 border-orange-500/40',
          btnClass: 'bg-orange-600 hover:bg-orange-500 text-white',
          hotkeyClass: 'text-orange-300',
        };
      case 'estacaDeGelo':
        return {
          icon: <Shield className="w-4 h-4 text-amber-300 shrink-0" />,
          boxClass: 'bg-amber-500/15 border-amber-500/40',
          btnClass: 'bg-amber-500 hover:bg-amber-400 text-slate-950',
          hotkeyClass: 'text-amber-300',
        };
      case 'laminaDeAgua':
        return {
          icon: <Wind className="w-4 h-4 text-orange-300 shrink-0" />,
          boxClass: 'bg-orange-500/15 border-orange-500/40',
          btnClass: 'bg-orange-500 hover:bg-orange-400 text-slate-950',
          hotkeyClass: 'text-orange-300',
        };
      case 'chuvaDePedras':
        return {
          icon: <Sparkles className="w-4 h-4 text-yellow-300 shrink-0" />,
          boxClass: 'bg-yellow-500/20 border-yellow-400/50',
          btnClass: 'bg-yellow-500 hover:bg-yellow-400 text-slate-950',
          hotkeyClass: 'text-yellow-300',
        };
    }
  }
  switch (skill) {
    case 'bolaDeFogo':
      return {
        icon: <Flame className="w-4 h-4 text-orange-400 shrink-0" />,
        boxClass: 'bg-orange-500/15 border-orange-500/40',
        btnClass: 'bg-orange-600 hover:bg-orange-500 text-white',
        hotkeyClass: 'text-orange-300',
      };
    case 'estacaDeGelo':
      return {
        icon: <Snowflake className="w-4 h-4 text-sky-400 shrink-0" />,
        boxClass: 'bg-sky-500/15 border-sky-500/40',
        btnClass: 'bg-sky-600 hover:bg-sky-500 text-white',
        hotkeyClass: 'text-sky-300',
      };
    case 'laminaDeAgua':
      return {
        icon: <Waves className="w-4 h-4 text-teal-400 shrink-0" />,
        boxClass: 'bg-teal-500/15 border-teal-500/40',
        btnClass: 'bg-teal-600 hover:bg-teal-500 text-white',
        hotkeyClass: 'text-teal-300',
      };
    case 'chuvaDePedras':
      return {
        icon: <Mountain className="w-4 h-4 text-amber-400 shrink-0" />,
        boxClass: 'bg-amber-500/15 border-amber-500/40',
        btnClass: 'bg-amber-600 hover:bg-amber-500 text-slate-950',
        hotkeyClass: 'text-amber-300',
      };
  }
}

function getUpgradeIcon(kind: UpgradeKind) {
  switch (kind) {
    case 'PoderArcano':
      return <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />;
    case 'Cadencia':
      return <Zap className="w-4 h-4 text-amber-400 shrink-0" />;
    case 'Precisao':
      return <Crosshair className="w-4 h-4 text-amber-300 shrink-0" />;
    case 'DanoCritico':
      return <Flame className="w-4 h-4 text-orange-400 shrink-0" />;
    case 'Perfuracao':
      return <ArrowRight className="w-4 h-4 text-cyan-400 shrink-0" />;
    case 'AreaDeEfeito':
      return <Maximize2 className="w-4 h-4 text-fuchsia-400 shrink-0" />;
    case 'Alcance':
      return <MoveUpRight className="w-4 h-4 text-sky-300 shrink-0" />;
    case 'Multidisparo':
      return <Layers className="w-4 h-4 text-violet-400 shrink-0" />;
    case 'Ricochete':
      return <Repeat className="w-4 h-4 text-teal-400 shrink-0" />;
    case 'DanoContinuo':
      return <Flame className="w-4 h-4 text-lime-400 shrink-0" />;
    case 'Agilidade':
      return <Wind className="w-4 h-4 text-emerald-400 shrink-0" />;
    case 'Aceleracao':
      return <Gauge className="w-4 h-4 text-emerald-300 shrink-0" />;
    case 'Esquiva':
      return <Feather className="w-4 h-4 text-teal-300 shrink-0" />;
    case 'VelocidadeDeAtaque':
      return <FastForward className="w-4 h-4 text-yellow-400 shrink-0" />;
    case 'Impulso':
      return <Timer className="w-4 h-4 text-sky-400 shrink-0" />;
    case 'Vitalidade':
      return <Shield className="w-4 h-4 text-rose-400 shrink-0" />;
    case 'Regeneracao':
      return <HeartPulse className="w-4 h-4 text-rose-300 shrink-0" />;
    case 'Armadura':
      return <ShieldCheck className="w-4 h-4 text-slate-300 shrink-0" />;
    case 'Resistencia':
      return <ShieldAlert className="w-4 h-4 text-indigo-400 shrink-0" />;
    case 'Escudo':
      return <CircleDot className="w-4 h-4 text-cyan-300 shrink-0" />;
    case 'Tenacidade':
      return <Anchor className="w-4 h-4 text-blue-400 shrink-0" />;
    case 'Ressurgimento':
      return <RefreshCw className="w-4 h-4 text-amber-300 shrink-0" />;
    case 'Sorte':
      return <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" />;
    case 'Experiencia':
      return <BookOpen className="w-4 h-4 text-sky-300 shrink-0" />;
    case 'Ganancia':
      return <Coins className="w-4 h-4 text-amber-400 shrink-0" />;
    case 'Magnetismo':
      return <Magnet className="w-4 h-4 text-indigo-300 shrink-0" />;
    case 'Descoberta':
      return <Compass className="w-4 h-4 text-amber-300 shrink-0" />;
    case 'Reciclagem':
      return <Recycle className="w-4 h-4 text-lime-300 shrink-0" />;
    case 'Mochila':
      return <Backpack className="w-4 h-4 text-violet-400 shrink-0" />;
    case 'Duracao':
      return <Hourglass className="w-4 h-4 text-amber-300 shrink-0" />;
    case 'ReducaoDeRecarga':
      return <Clock className="w-4 h-4 text-cyan-300 shrink-0" />;
    case 'Invocacao':
      return <Ghost className="w-4 h-4 text-purple-300 shrink-0" />;
    case 'Aura':
      return <Radio className="w-4 h-4 text-sky-400 shrink-0" />;
    case 'Drenagem':
      return <Droplet className="w-4 h-4 text-rose-400 shrink-0" />;
    case 'Explosao':
      return <Bomb className="w-4 h-4 text-orange-400 shrink-0" />;
    case 'Execucao':
      return <Skull className="w-4 h-4 text-red-400 shrink-0" />;
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<BielSceneController | null>(null);
  const noticeIdRef = useRef(1);

  const [platform] = useState<PlatformKind>(() => detectPlatform());
  const isMobile = platform === 'mobile';
  const [inMenu, setInMenu] = useState(true);
  const [isPortrait, setIsPortrait] = useState(() => isPortraitViewport());

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [devBielAnimOpen, setDevBielAnimOpen] = useState(false);
  const [devFrancisAnimOpen, setDevFrancisAnimOpen] = useState(false);
  const [devTailPhysicsOpen, setDevTailPhysicsOpen] = useState(true);
  const [devSlimePhysicsOpen, setDevSlimePhysicsOpen] = useState(false);
  const [devSlimeRegion, setDevSlimeRegion] = useState<
    'global' | SlimeBodyRegionId
  >('global');
  const [drawerTab, setDrawerTab] = useState<'melhorias' | 'habilidades' | null>(
    null,
  );
  const [upgradeCategory, setUpgradeCategory] = useState<
    'todos' | UpgradeCategory
  >('todos');
  const drawerTabRef = useRef<'melhorias' | 'habilidades' | null>(null);
  drawerTabRef.current = drawerTab;
  const inMenuRef = useRef(true);
  inMenuRef.current = inMenu;
  const [muted, setMuted] = useState(false);
  const [notice, setNotice] = useState<ToastNotice | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsOpenRef = useRef(false);
  settingsOpenRef.current = settingsOpen;
  const [dialogueNpcId, setDialogueNpcId] = useState<NpcId | null>(null);
  const [dialogueLineIdx, setDialogueLineIdx] = useState(0);
  const [typedCharCount, setTypedCharCount] = useState(0);
  const [cityDialogueNpcId, setCityDialogueNpcId] = useState<string | null>(
    null,
  );
  const [cityDialogueLineIdx, setCityDialogueLineIdx] = useState(0);
  const [cityDialogueTopicIdx, setCityDialogueTopicIdx] = useState<
    number | null
  >(null);
  const [cityDialogueFeedback, setCityDialogueFeedback] = useState<
    string | null
  >(null);
  const [cityTypedCharCount, setCityTypedCharCount] = useState(0);
  const hudRef = useRef<HudSnapshot>(INITIAL_HUD);
  hudRef.current = hud;
  const dialogueNpcIdRef = useRef<NpcId | null>(null);
  dialogueNpcIdRef.current = dialogueNpcId;
  const dialogueLineIdxRef = useRef(0);
  dialogueLineIdxRef.current = dialogueLineIdx;
  const cityDialogueNpcIdRef = useRef<string | null>(null);
  cityDialogueNpcIdRef.current = cityDialogueNpcId;
  const cityDialogueLineIdxRef = useRef(0);
  cityDialogueLineIdxRef.current = cityDialogueLineIdx;
  const cityDialogueTopicIdxRef = useRef<number | null>(null);
  cityDialogueTopicIdxRef.current = cityDialogueTopicIdx;
  const cityDialogueFeedbackRef = useRef<string | null>(null);
  cityDialogueFeedbackRef.current = cityDialogueFeedback;
  const triggerAutosaveRef = useRef<() => void>(() => {});
  const proPixelizer = DEFAULT_PRO_PIXELIZER_SETTINGS;

  const forceCssLandscape = isMobile && isPortrait;

  const showNotice = useCallback(
    (text: string, tone: 'info' | 'gold' | 'unlock' | 'warn' = 'info') => {
      const id = noticeIdRef.current++;
      setNotice({ id, text, tone });
      window.setTimeout(() => {
        setNotice((curr) => (curr && curr.id === id ? null : curr));
      }, 2800);
    },
    [],
  );

  useEffect(() => {
    return onFirebaseAuthChange((u) => setFirebaseUser(u));
  }, []);

  // No celular, ativa tela cheia e modo paisagem automaticamente sem perguntar
  useEffect(() => {
    if (!isMobile) return;

    const activateAutoFullscreenLandscape = () => {
      void enterMobileFullscreenAndLandscape().finally(() => {
        setIsPortrait(isPortraitViewport());
      });
    };

    activateAutoFullscreenLandscape();

    const onFirstOrMissingGesture = () => {
      if (!document.fullscreenElement || isPortraitViewport()) {
        activateAutoFullscreenLandscape();
      }
    };

    window.addEventListener('pointerdown', onFirstOrMissingGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener('touchstart', onFirstOrMissingGesture, {
      capture: true,
      passive: true,
    });

    return () => {
      window.removeEventListener('pointerdown', onFirstOrMissingGesture, {
        capture: true,
      });
      window.removeEventListener('touchstart', onFirstOrMissingGesture, {
        capture: true,
      });
    };
  }, [isMobile]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const controller = new BielSceneController(mount, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onNotification: (msg, tone) => showNotice(msg, tone),
      onInteract: (nearAltar, nearCityAltar) => {
        if (dialogueNpcIdRef.current !== null) {
          setDialogueNpcId(null);
          return;
        }
        if (cityDialogueNpcIdRef.current !== null) {
          setCityDialogueNpcId(null);
          return;
        }
        if (drawerTabRef.current !== null) {
          setDrawerTab(null);
        } else if (nearAltar || nearCityAltar) {
          setDrawerTab('melhorias');
        } else {
          showNotice(
            'Aproxime-se do Altar ou Santuário (siga a seta dourada) e pressione E para interagir.',
            'info',
          );
        }
      },
      onNpcInteract: (npcId) => {
        const currentHud = hudRef.current;
        const bossDefeated = isZoneBossDefeated(
          NPC_DEFINITIONS[npcId].zone,
          currentHud,
        );
        const entry = currentHud.quests[npcId];
        const resolved = resolveNpcQuestView(npcId, entry, bossDefeated);

        if (dialogueNpcIdRef.current !== npcId) {
          setDrawerTab(null);
          setCityDialogueNpcId(null);
          setDialogueNpcId(npcId);
          setDialogueLineIdx(0);
          return;
        }

        const maxIdx = Math.max(0, resolved.dialogueLines.length - 1);
        if (dialogueLineIdxRef.current < maxIdx) {
          setDialogueLineIdx((idx) => Math.min(maxIdx, idx + 1));
          return;
        }

        if (resolved.status === 'available' || resolved.status === 'ready') {
          controllerRef.current?.interactWithNpc(npcId);
          triggerAutosaveRef.current();
          if (
            resolved.stage === 'main' &&
            resolved.status === 'ready' &&
            bossDefeated
          ) {
            setDialogueLineIdx(0);
          } else {
            setDialogueNpcId(null);
            setDialogueLineIdx(0);
          }
        } else {
          setDialogueNpcId(null);
          setDialogueLineIdx(0);
        }
      },
      onCityNpcInteract: (cityNpcId) => {
        const profile = getCityNpcProfile(cityNpcId);
        if (cityDialogueNpcIdRef.current !== cityNpcId) {
          setDrawerTab(null);
          setDialogueNpcId(null);
          setCityDialogueNpcId(cityNpcId);
          setCityDialogueLineIdx(0);
          setCityDialogueTopicIdx(null);
          setCityDialogueFeedback(null);
          return;
        }
        if (
          cityDialogueTopicIdxRef.current !== null ||
          cityDialogueFeedbackRef.current !== null
        ) {
          setCityDialogueNpcId(null);
          return;
        }
        const maxIdx = Math.max(0, profile.greeting.length - 1);
        if (cityDialogueLineIdxRef.current < maxIdx) {
          setCityDialogueLineIdx((idx) => Math.min(maxIdx, idx + 1));
        } else {
          setCityDialogueNpcId(null);
        }
      },
      onCrossplayStatus: (st) => {
        if (st === 'disconnected') {
          showNotice('Reconectando à sala crossplay...', 'warn');
        }
      },
    });
    controllerRef.current = controller;

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && settingsOpenRef.current) {
        e.preventDefault();
        setSettingsOpen(false);
        return;
      }
      if (inMenuRef.current) return;
      if (dialogueNpcIdRef.current !== null) {
        if (e.code === 'Escape') {
          e.preventDefault();
          setDialogueNpcId(null);
        }
        return;
      }
      if (cityDialogueNpcIdRef.current !== null) {
        if (e.code === 'Escape') {
          e.preventDefault();
          setCityDialogueNpcId(null);
        }
        return;
      }
      if (e.code === 'Tab' || e.code === 'KeyB') {
        e.preventDefault();
        setDrawerTab((prev) => (prev === 'melhorias' ? null : 'melhorias'));
      } else if (e.code === 'KeyK') {
        e.preventDefault();
        setDrawerTab((prev) =>
          prev === 'habilidades' ? null : 'habilidades',
        );
      } else if (e.code === 'Escape' && drawerTabRef.current !== null) {
        e.preventDefault();
        setDrawerTab(null);
      }
    };
    const onViewportChange = () => {
      setIsPortrait(isPortraitViewport());
      requestAnimationFrame(() => controller.onResize());
    };

    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('orientationchange', onViewportChange);
    document.addEventListener('fullscreenchange', onViewportChange);

    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('orientationchange', onViewportChange);
      document.removeEventListener('fullscreenchange', onViewportChange);
      controller.dispose();
      controllerRef.current = null;
    };
  }, [showNotice]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      controllerRef.current?.setRotatedLandscape(forceCssLandscape);
    });
    return () => cancelAnimationFrame(raf);
  }, [forceCssLandscape]);

  useEffect(() => {
    controllerRef.current?.setProPixelizerSettings(proPixelizer);
  }, [proPixelizer]);

  const handleStartGame = async ({
    mode,
    character,
    playerName,
    roomCode,
  }: {
    mode: GameMode;
    character: CharacterId;
    playerName: string;
    roomCode: string;
  }) => {
    soundEngine.unlock();

    if (isMobile) {
      await enterMobileFullscreenAndLandscape();
      setIsPortrait(isPortraitViewport());
    }

    if (mode === 'crossplay') {
      controllerRef.current?.startCrossplaySession(
        roomCode,
        playerName,
        platform,
        character,
      );
    } else if (mode === 'devtest') {
      controllerRef.current?.startDevTestSession(character);
    } else {
      controllerRef.current?.startSoloSession(character);
    }
    setDrawerTab(null);
    setInMenu(false);
  };

  const triggerAutosave = useCallback(() => {
    const ctrl = controllerRef.current;
    if (!ctrl || hud.mode !== 'solo') return;
    const snap = ctrl.exportCurrentSave('autosave', 'Salvamento Automático');
    if (snap) {
      void saveToSlot(firebaseUser?.uid ?? null, snap).catch(() => {
        // Falha silenciosa no autosave em nuvem; local já salvo
      });
    }
  }, [firebaseUser, hud.mode]);
  triggerAutosaveRef.current = triggerAutosave;

  useEffect(() => {
    if (dialogueNpcId && (inMenu || hud.nearNpc?.id !== dialogueNpcId)) {
      setDialogueNpcId(null);
    }
  }, [dialogueNpcId, inMenu, hud.nearNpc?.id]);

  useEffect(() => {
    if (
      cityDialogueNpcId &&
      (inMenu || hud.nearCityNpc?.id !== cityDialogueNpcId)
    ) {
      setCityDialogueNpcId(null);
      setCityDialogueLineIdx(0);
      setCityDialogueTopicIdx(null);
      setCityDialogueFeedback(null);
    }
  }, [
    cityDialogueNpcId,
    inMenu,
    hud.nearCityNpc?.id,
    hud.activeInterior?.buildingId,
  ]);

  useEffect(() => {
    const paused =
      !inMenu && (dialogueNpcId !== null || cityDialogueNpcId !== null);
    controllerRef.current?.setPaused(paused);
    controllerRef.current?.setActiveDialogueNpc(
      !inMenu && dialogueNpcId !== null ? dialogueNpcId : null,
    );
    controllerRef.current?.setActiveCityNpc(
      !inMenu && cityDialogueNpcId !== null ? cityDialogueNpcId : null,
    );
  }, [inMenu, dialogueNpcId, cityDialogueNpcId]);

  const handleLoadSavedGame = async (save: SavedGameSlot) => {
    soundEngine.unlock();
    if (isMobile) {
      await enterMobileFullscreenAndLandscape();
      setIsPortrait(isPortraitViewport());
    }
    controllerRef.current?.loadSavedSoloSession(save);
    setSaveModalOpen(false);
    setDrawerTab(null);
    setInMenu(false);
    showNotice(
      `Jogo carregado: ${CHARACTERS[save.character].name} (${save.gold} ouro)!`,
      'gold',
    );
  };

  const handleReturnToMenu = () => {
    triggerAutosave();
    controllerRef.current?.returnToMenu();
    setDrawerTab(null);
    setSaveModalOpen(false);
    setInMenu(true);
  };

  const handleToggleMute = () => {
    soundEngine.unlock();
    const next = !muted;
    soundEngine.muted = next;
    setMuted(next);
  };

  const handleBuyUpgrade = (kind: UpgradeKind) => {
    controllerRef.current?.buyUpgrade(kind);
    triggerAutosave();
  };

  const handleUseReturn = () => {
    controllerRef.current?.useReturnSkill();
  };

  const handleUseBielSkill = (skill: BielSkillId, autoAim = false) => {
    controllerRef.current?.useBielSkill(skill, autoAim);
  };

  const handleBuySkill = (skill: BielSkillId) => {
    if (controllerRef.current?.buySkill(skill)) {
      triggerAutosave();
    }
  };

  const handleToggleEquipSkill = (skill: BielSkillId) => {
    if (controllerRef.current?.toggleEquipSkill(skill)) {
      triggerAutosave();
    }
  };

  const handleUnlockZone2 = () => {
    if (controllerRef.current?.unlockZone2()) {
      triggerAutosave();
    }
  };

  const handleUnlockZone3 = () => {
    if (controllerRef.current?.unlockZone3()) {
      triggerAutosave();
    }
  };

  const handleUnlockZone4 = () => {
    if (controllerRef.current?.unlockZone4()) {
      triggerAutosave();
    }
  };

  const handleInteractCitySanctuary = () => {
    controllerRef.current?.interactWithCitySanctuary();
    setDrawerTab('melhorias');
    triggerAutosave();
  };

  const handleOpenNpcDialogue = (npcId: NpcId) => {
    setDrawerTab(null);
    setCityDialogueNpcId(null);
    setDialogueNpcId(npcId);
    setDialogueLineIdx(0);
  };

  const handleOpenCityNpcDialogue = (cityNpcId: string) => {
    setDrawerTab(null);
    setDialogueNpcId(null);
    setCityDialogueNpcId(cityNpcId);
    setCityDialogueLineIdx(0);
    setCityDialogueTopicIdx(null);
    setCityDialogueFeedback(null);
  };

  const handleSelectCityTopic = (topicIdx: number) => {
    setCityDialogueFeedback(null);
    setCityDialogueTopicIdx(topicIdx);
  };

  const handleCityNpcService = (cityNpcId: string) => {
    const res = controllerRef.current?.performCityNpcService(cityNpcId);
    if (!res) return;
    if (res.action === 'open_upgrades') {
      setCityDialogueNpcId(null);
      setDrawerTab('melhorias');
      return;
    }
    if (res.action === 'open_skills') {
      setCityDialogueNpcId(null);
      setDrawerTab('habilidades');
      return;
    }
    if (res.ok) {
      triggerAutosave();
    }
    if (res.feedback) {
      setCityDialogueTopicIdx(null);
      setCityDialogueFeedback(res.feedback);
    }
  };

  const handleConfirmNpcDialogueAction = (
    npcId: NpcId,
    stage: 'main' | 'extra',
    status: 'available' | 'active' | 'ready' | 'completed',
    bossDefeated: boolean,
  ) => {
    if (status === 'available' || status === 'ready') {
      controllerRef.current?.interactWithNpc(npcId);
      triggerAutosave();
      if (stage === 'main' && status === 'ready' && bossDefeated) {
        setDialogueLineIdx(0);
      } else {
        setDialogueNpcId(null);
        setDialogueLineIdx(0);
      }
    } else {
      setDialogueNpcId(null);
      setDialogueLineIdx(0);
    }
  };

  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const bagFull = hud.carriedDrops.length >= hud.maxCarry;
  const charProfile = CHARACTERS[hud.character];
  const returnReady = hud.returnCooldown <= 0;
  const atUpgradeLocation = hud.nearAltar || hud.nearCityAltar;
  const unlockedSkills = hud.unlockedSkills ?? [];
  const equippedSkills = hud.equippedSkills ?? [];
  const trackedQuests = NPC_ORDER.map((npcId) => {
    const def = NPC_DEFINITIONS[npcId];
    const q = hud.quests?.[npcId];
    if (!q) return null;
    const bossDefeated = isZoneBossDefeated(def.zone, hud);
    const view = resolveNpcQuestView(npcId, q, bossDefeated);
    if (view.status !== 'active' && view.status !== 'ready') return null;
    return { npcId, def, view };
  }).filter((item): item is NonNullable<typeof item> => item !== null);

  const activeDialogue =
    dialogueNpcId && hud.nearNpc?.id === dialogueNpcId
      ? (() => {
          const def = NPC_DEFINITIONS[dialogueNpcId];
          const bossDefeated = isZoneBossDefeated(def.zone, hud);
          const entry = hud.quests[dialogueNpcId];
          const view = resolveNpcQuestView(dialogueNpcId, entry, bossDefeated);
          const safeIdx = Math.min(
            dialogueLineIdx,
            Math.max(0, view.dialogueLines.length - 1),
          );
          return { def, bossDefeated, view, safeIdx };
        })()
      : null;

  const activeDialogueText = activeDialogue
    ? (activeDialogue.view.dialogueLines[activeDialogue.safeIdx] ?? '')
    : '';
  const activeDialogueKey = activeDialogue
    ? `${activeDialogue.def.id}:${activeDialogue.view.stage}:${activeDialogue.view.status}:${activeDialogue.safeIdx}`
    : '';

  useEffect(() => {
    if (!activeDialogueText) {
      setTypedCharCount(0);
      return;
    }
    setTypedCharCount(0);
    const total = activeDialogueText.length;
    const step = total > 130 ? 2 : 1;
    const timer = window.setInterval(() => {
      setTypedCharCount((prev) => {
        if (prev + step >= total) {
          window.clearInterval(timer);
          return total;
        }
        return prev + step;
      });
    }, 16);
    return () => window.clearInterval(timer);
  }, [activeDialogueKey, activeDialogueText]);

  const isDialogueTyping =
    Boolean(activeDialogue) && typedCharCount < activeDialogueText.length;
  const visibleDialogueText = activeDialogueText.slice(0, typedCharCount);

  const activeCityDialogue =
    cityDialogueNpcId && hud.nearCityNpc?.id === cityDialogueNpcId
      ? (() => {
          const profile = getCityNpcProfile(cityDialogueNpcId);
          const safeIdx = Math.min(
            cityDialogueLineIdx,
            Math.max(0, profile.greeting.length - 1),
          );
          return { profile, safeIdx };
        })()
      : null;

  const activeCityDialogueText = activeCityDialogue
    ? (cityDialogueFeedback ??
        (cityDialogueTopicIdx !== null
          ? activeCityDialogue.profile.topics[cityDialogueTopicIdx]?.reply
          : activeCityDialogue.profile.greeting[activeCityDialogue.safeIdx]) ??
        '')
    : '';
  const activeCityDialogueKey = activeCityDialogue
    ? cityDialogueFeedback
      ? `${activeCityDialogue.profile.id}:fb:${cityDialogueFeedback}`
      : cityDialogueTopicIdx !== null
        ? `${activeCityDialogue.profile.id}:topic:${cityDialogueTopicIdx}`
        : `${activeCityDialogue.profile.id}:greet:${activeCityDialogue.safeIdx}`
    : '';

  useEffect(() => {
    if (!activeCityDialogueText) {
      setCityTypedCharCount(0);
      return;
    }
    setCityTypedCharCount(0);
    const total = activeCityDialogueText.length;
    const step = total > 130 ? 2 : 1;
    const timer = window.setInterval(() => {
      setCityTypedCharCount((prev) => {
        if (prev + step >= total) {
          window.clearInterval(timer);
          return total;
        }
        return prev + step;
      });
    }, 16);
    return () => window.clearInterval(timer);
  }, [activeCityDialogueKey, activeCityDialogueText]);

  const isCityDialogueTyping =
    Boolean(activeCityDialogue) &&
    cityTypedCharCount < activeCityDialogueText.length;
  const visibleCityDialogueText = activeCityDialogueText.slice(
    0,
    cityTypedCharCount,
  );

  return (
    <div
      className={
        forceCssLandscape
          ? 'fixed top-0 left-full overflow-hidden bg-slate-950'
          : 'relative w-screen h-screen overflow-hidden bg-slate-950'
      }
      style={
        forceCssLandscape
          ? {
              width: '100dvh',
              height: '100dvw',
              transform: 'rotate(90deg)',
              transformOrigin: 'top left',
            }
          : undefined
      }
    >
      {/* Container isolado para o WebGL Canvas */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Menu Inicial */}
      {inMenu && (
        <MainMenu
          detectedPlatform={platform}
          proPixelizer={proPixelizer}
          onStartGame={handleStartGame}
          onOpenLoadModal={() => setSaveModalOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {/* Modal de Configurações */}
      <SettingsModal
        open={settingsOpen}
        isMobile={isMobile}
        proPixelizer={proPixelizer}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Modal de Salvar e Carregar */}
      <SaveLoadModal
        open={saveModalOpen}
        mode={inMenu ? 'menu' : 'ingame'}
        isMobile={isMobile}
        user={firebaseUser}
        onClose={() => setSaveModalOpen(false)}
        onGetSnapshot={(slotId, slotName) =>
          controllerRef.current?.exportCurrentSave(slotId, slotName) ?? null
        }
        onLoadSave={(save) => void handleLoadSavedGame(save)}
        onNotify={showNotice}
      />

      {/* HUD em jogo */}
      {!inMenu && (
        <>
          {/* Barra Superior Compacta */}
          <div className="pointer-events-none absolute top-3 left-3 right-3 z-10 flex items-start justify-between gap-2">
            <div className="pointer-events-auto rounded-xl bg-slate-950/90 border border-slate-800 px-3 py-2 sm:px-4 sm:py-2.5 shadow-lg max-w-[56%] sm:max-w-[430px]">
              <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-200 flex-wrap">
                <span
                  className="font-display font-bold"
                  style={{ color: charProfile.accentHex }}
                >
                  {charProfile.name}
                </span>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span className="text-[11px] text-slate-400">
                  {charProfile.species}
                </span>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span className="text-sky-300 font-medium">
                  {hud.activeSewer
                    ? `Subsolo · ${hud.activeSewer.name}`
                    : hud.activeInterior
                      ? `Interior · ${hud.activeInterior.name}`
                      : getZoneLabel(hud.zone)}
                </span>
                {hud.dayNight && (
                  <>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-mono-num text-[11px] ${
                        hud.dayNight.isNight ? 'text-indigo-300' : 'text-amber-300'
                      }`}
                    >
                      {hud.dayNight.isNight ? (
                        <Moon className="w-3 h-3 shrink-0" />
                      ) : (
                        <Sun className="w-3 h-3 shrink-0" />
                      )}
                      {hud.dayNight.clockText} · {hud.dayNight.phaseLabel}
                      {hud.dayNight.isNight && !hud.activeSewer && hud.zone !== 4
                        ? ' · Caça Noturna'
                        : ''}
                    </span>
                  </>
                )}
                {hud.mode === 'crossplay' && hud.roomCode && (
                  <>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-300 font-mono-num text-[11px]">
                      <Users className="w-3 h-3" />
                      {hud.roomCode} ({hud.connectedPlayers.length})
                    </span>
                  </>
                )}
                {hud.mode === 'devtest' && (
                  <>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-300 font-semibold text-[11px]">
                      <FlaskConical className="w-3 h-3" />
                      Teste Dev
                    </span>
                  </>
                )}
              </div>

              <div className="mt-1.5 flex items-center gap-3">
                {/* Vida */}
                <div className="flex-1 min-w-[96px]">
                  <div className="flex items-center justify-between text-[11px] mb-0.5">
                    <span className="flex items-center gap-1 text-slate-300">
                      <Heart className="w-3 h-3 text-rose-400" />
                      Vida
                    </span>
                    <span className="font-mono-num text-slate-200">
                      {hud.hp}/{hud.maxHp}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-rose-500 transition-[width] duration-150"
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                </div>

                {/* Ouro */}
                <div className="flex items-center gap-1.5 text-xs shrink-0">
                  <Coins className="w-3.5 h-3.5 text-amber-400" />
                  <span className="font-mono-num font-bold text-amber-300">
                    {hud.gold}
                  </span>
                </div>

                {/* Mochila */}
                <div className="flex items-center gap-1.5 text-xs shrink-0">
                  <Backpack
                    className={`w-3.5 h-3.5 ${
                      bagFull ? 'text-amber-400' : 'text-sky-400'
                    }`}
                  />
                  <span
                    className={`font-mono-num font-bold ${
                      bagFull ? 'text-amber-300' : 'text-slate-100'
                    }`}
                  >
                    {hud.carriedDrops.length}/{hud.maxCarry}
                  </span>
                </div>

                {(hud.comboStep ?? 0) > 0 && (
                  <span className="inline-flex items-center rounded-md bg-amber-500/15 border border-amber-500/45 px-1.5 py-0.5 text-[10px] font-mono-num font-bold text-amber-300 shrink-0">
                    Combo {hud.comboStep}/3
                  </span>
                )}
              </div>

              {hud.activeBuffs && hud.activeBuffs.length > 0 && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {hud.activeBuffs.map((buff) => (
                    <span
                      key={buff.id}
                      title={buff.description}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-950/85 border border-emerald-500/45 px-1.5 py-0.5 text-[10px] text-emerald-200"
                    >
                      <Sparkles className="w-2.5 h-2.5 text-emerald-300 shrink-0" />
                      <span className="font-semibold">{buff.label}</span>
                      <span className="font-mono-num text-emerald-300">
                        {Math.ceil(buff.remaining)}s
                      </span>
                    </span>
                  ))}
                </div>
              )}

              {hud.character === 'francis' && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-mono-num ${
                      (hud.francisGraniteStacks ?? 0) >= 5
                        ? 'bg-amber-500/25 border-amber-400 text-amber-200 font-bold'
                        : 'bg-stone-900/90 border-stone-700 text-amber-200/90'
                    }`}
                  >
                    <Mountain className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                    <span>
                      Granito {hud.francisGraniteStacks ?? 0}/5
                      {(hud.francisGraniteStacks ?? 0) >= 5 ? ' · Golpe!' : ''}
                    </span>
                  </span>

                  {(hud.francisMountainSkinTimer ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-yellow-950/85 border border-yellow-500/50 px-1.5 py-0.5 text-[10px] font-mono-num text-yellow-200">
                      <Shield className="w-2.5 h-2.5 text-yellow-300 shrink-0" />
                      <span>
                        Escudo {hud.francisMountainShield ?? 0} ·{' '}
                        {(hud.francisMountainSkinTimer ?? 0).toFixed(1)}s
                      </span>
                    </span>
                  )}

                  {hud.francisColossus?.active && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-orange-950/90 border border-amber-400/70 px-1.5 py-0.5 text-[10px] font-mono-num font-semibold text-amber-200">
                      <Mountain className="w-2.5 h-2.5 text-amber-300 shrink-0" />
                      <span>
                        Colosso {hud.francisColossus.hp}/{hud.francisColossus.maxHp}
                        {(hud.francisColossus.shield ?? 0) > 0
                          ? ` (+${hud.francisColossus.shield})`
                          : ''}{' '}
                        · {hud.francisColossus.timer.toFixed(1)}s
                      </span>
                    </span>
                  )}

                  {(hud.francisExhaustionTimer ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-rose-950/90 border border-rose-500/60 px-1.5 py-0.5 text-[10px] font-mono-num font-semibold text-rose-200">
                      <ShieldAlert className="w-2.5 h-2.5 text-rose-400 shrink-0" />
                      <span>
                        Exaustão {(hud.francisExhaustionTimer ?? 0).toFixed(1)}s
                      </span>
                    </span>
                  )}
                </div>
              )}

              {hud.character === 'martins' && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-mono-num ${
                      (hud.martinsCadenceStacks ?? 0) >= 5
                        ? 'bg-amber-500/25 border-amber-400 text-amber-200 font-bold'
                        : 'bg-stone-900/90 border-stone-700 text-amber-200/90'
                    }`}
                  >
                    <Zap className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                    <span>
                      Cadência {hud.martinsCadenceStacks ?? 0}/5
                      {(hud.martinsCadenceStacks ?? 0) >= 5
                        ? ` · Golpe (${hud.martinsLastStrikeForm ?? 'soco'})!`
                        : ''}
                    </span>
                  </span>

                  {(hud.martinsGuardTimer ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-yellow-950/85 border border-yellow-500/50 px-1.5 py-0.5 text-[10px] font-mono-num text-yellow-200">
                      <Shield className="w-2.5 h-2.5 text-yellow-300 shrink-0" />
                      <span>
                        Guarda Frontal · {(hud.martinsGuardTimer ?? 0).toFixed(1)}s
                      </span>
                    </span>
                  )}

                  {(hud.martinsGuardCounterTimer ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-orange-950/90 border border-orange-400/70 px-1.5 py-0.5 text-[10px] font-mono-num font-semibold text-orange-200">
                      <Flame className="w-2.5 h-2.5 text-orange-400 shrink-0" />
                      <span>
                        Contra-ataque! {(hud.martinsGuardCounterTimer ?? 0).toFixed(1)}s
                      </span>
                    </span>
                  )}

                  {(hud.martinsStepReachBuffTimer ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-950/85 border border-emerald-500/50 px-1.5 py-0.5 text-[10px] font-mono-num text-emerald-200">
                      <Sparkles className="w-2.5 h-2.5 text-emerald-300 shrink-0" />
                      <span>
                        Alcance + · {(hud.martinsStepReachBuffTimer ?? 0).toFixed(1)}s
                      </span>
                    </span>
                  )}

                  {(hud.martinsUltTimer ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-950/90 border border-amber-400/75 px-1.5 py-0.5 text-[10px] font-mono-num font-semibold text-amber-200">
                      <Orbit className="w-2.5 h-2.5 text-amber-300 shrink-0" />
                      <span>
                        Roda de Combate{hud.martinsUltEmpowered ? ' ★' : ''} ·{' '}
                        {(hud.martinsUltTimer ?? 0).toFixed(1)}s
                      </span>
                    </span>
                  )}
                </div>
              )}

              {hud.character === 'taiga' && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-mono-num ${
                      hud.taigaTigerForm
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 font-bold'
                        : 'bg-orange-950/85 border-orange-500/50 text-orange-200'
                    }`}
                  >
                    <Flame className="w-2.5 h-2.5 text-orange-400 shrink-0" />
                    <span>
                      {hud.taigaTigerForm
                        ? 'Tigresa Divina · Predadora'
                        : `Essência ${hud.taigaEssence ?? 0}%`}
                    </span>
                  </span>

                  {!hud.taigaTigerForm &&
                    (hud.taigaGuardTimer ?? 0) > 0 &&
                    (hud.taigaGuardShield ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-950/85 border border-amber-400/60 px-1.5 py-0.5 text-[10px] font-mono-num text-amber-200">
                        <Shield className="w-2.5 h-2.5 text-amber-300 shrink-0" />
                        <span>
                          Bênção {hud.taigaGuardShield}
                          {hud.taigaGuardStoredEnergy
                            ? ` (+${hud.taigaGuardStoredEnergy})`
                            : ''}{' '}
                          · {(hud.taigaGuardTimer ?? 0).toFixed(1)}s
                        </span>
                      </span>
                    )}

                  {(hud.taigaPredatorHasteTimer ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-rose-950/90 border border-rose-400/70 px-1.5 py-0.5 text-[10px] font-mono-num font-semibold text-rose-200">
                      <Zap className="w-2.5 h-2.5 text-rose-300 shrink-0" />
                      <span>
                        Frenesi Predador ·{' '}
                        {(hud.taigaPredatorHasteTimer ?? 0).toFixed(1)}s
                      </span>
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Barra do Chefe da Zona no Centro Superior (PC) */}
            {!isMobile && hud.activeBoss && (
              <div
                className={`flex flex-col w-72 rounded-xl bg-slate-950/90 border px-3.5 py-2 shadow-lg ${
                  hud.activeBoss.phase === 2
                    ? 'border-rose-500/60'
                    : 'border-amber-500/45'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`flex items-center gap-1.5 font-semibold truncate ${
                      hud.activeBoss.phase === 2
                        ? 'text-rose-300'
                        : 'text-amber-300'
                    }`}
                  >
                    <Skull
                      className={`w-3.5 h-3.5 shrink-0 ${
                        hud.activeBoss.phase === 2
                          ? 'text-rose-400'
                          : 'text-amber-400'
                      }`}
                    />
                    <span className="truncate">{hud.activeBoss.name}</span>
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {(hud.activeBoss.ascensionTier ?? 0) > 0 && (
                      <span className="rounded bg-violet-500/20 border border-violet-400/50 px-1 py-0.5 text-[10px] font-semibold text-violet-200">
                        Ascendido
                      </span>
                    )}
                    {hud.activeBoss.phase === 2 && (
                      <span className="rounded bg-rose-500/20 border border-rose-400/50 px-1 py-0.5 text-[10px] font-semibold text-rose-200">
                        Fase 2
                      </span>
                    )}
                    <span className="font-mono-num text-[11px] text-slate-300">
                      {hud.activeBoss.hp}/{hud.activeBoss.maxHp}
                    </span>
                  </div>
                </div>
                <div className="mt-1.5 h-2 w-full rounded bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-[width] duration-150 ${
                      hud.activeBoss.phase === 2 ? 'bg-rose-500' : 'bg-amber-500'
                    }`}
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(
                          100,
                          (hud.activeBoss.hp / hud.activeBoss.maxHp) * 100,
                        ),
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Ações Rápidas no Topo Direito */}
            <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
              {isMobile && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setDrawerTab((v) =>
                        v === 'melhorias' ? null : 'melhorias',
                      )
                    }
                    className={`min-h-[44px] px-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                      drawerTab === 'melhorias'
                        ? 'bg-amber-500 border-amber-400 text-slate-950'
                        : 'bg-slate-950/90 border-slate-800 text-slate-100'
                    }`}
                  >
                    Melhorias
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDrawerTab((v) =>
                        v === 'habilidades' ? null : 'habilidades',
                      )
                    }
                    className={`min-h-[44px] px-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                      drawerTab === 'habilidades'
                        ? 'bg-sky-500 border-sky-400 text-slate-950'
                        : 'bg-slate-950/90 border-slate-800 text-slate-100'
                    }`}
                  >
                    Habilidades
                  </button>
                </>
              )}

              {hud.mode !== 'devtest' && (
                <button
                  type="button"
                  onClick={() => setSaveModalOpen(true)}
                  aria-label="Salvar e carregar jogo"
                  className="min-h-[44px] px-2.5 sm:px-3 flex items-center gap-1.5 rounded-xl bg-slate-950/90 border border-slate-800 text-xs font-medium text-amber-300 hover:text-amber-200 cursor-pointer"
                >
                  <Save className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Salvar/Carregar</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Configurações"
                className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                  proPixelizer.enabled
                    ? 'bg-sky-950/90 border-sky-500/60 text-sky-300 hover:text-white'
                    : 'bg-slate-950/90 border-slate-800 text-slate-200 hover:text-white'
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={muted ? 'Ativar som' : 'Silenciar som'}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-950/90 border border-slate-800 text-slate-200 hover:text-white cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={handleReturnToMenu}
                aria-label="Voltar ao menu inicial"
                className="min-h-[44px] px-3 flex items-center gap-1.5 rounded-xl bg-slate-950/90 border border-slate-800 text-xs font-medium text-slate-200 hover:text-white cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span className="hidden sm:inline">Menu</span>
              </button>
            </div>
          </div>

          {/* Painel Rápido do Modo Teste Dev (Teleporte entre mapas & Utilitários) */}
          {hud.mode === 'devtest' && (
            <div className="pointer-events-auto absolute top-[66px] right-3 z-10 w-[min(276px,90%)] max-h-[calc(100vh-140px)] overflow-y-auto rounded-xl bg-slate-950/92 border border-amber-500/45 p-2.5 shadow-xl">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  Teleporte de Mapa
                </span>
                <span className="text-[10px] text-slate-400">
                  Todos liberados
                </span>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {([1, 2, 3, 4, 5, 6, 7] as ZoneId[]).map((zId) => {
                  const active = hud.zone === zId;
                  const label =
                    zId === 4
                      ? 'Parte 4 · Cidade'
                      : zId === 5
                        ? 'Parte 5 · Oeste'
                        : zId === 6
                          ? 'Parte 6 · Norte'
                          : zId === 7
                            ? 'Parte 7 · Leste'
                            : `Parte ${zId}`;
                  return (
                    <button
                      key={zId}
                      type="button"
                      onClick={() => controllerRef.current?.teleportToZone(zId)}
                      className={`min-h-[34px] px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-2.5 pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                    <Users className="w-3.5 h-3.5 shrink-0" />
                    Trocar Personagem
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {CHARACTERS[hud.character].name}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {CHARACTER_LIST.map((char) => {
                    const active = hud.character === char.id;
                    return (
                      <button
                        key={char.id}
                        type="button"
                        onClick={() =>
                          controllerRef.current?.switchDevCharacter(char.id)
                        }
                        title={`${char.name} · ${char.role}`}
                        style={
                          active
                            ? {
                                borderColor: char.accentHex,
                                backgroundColor: `${char.accentHex}26`,
                                color: char.accentHex,
                              }
                            : undefined
                        }
                        className={`min-h-[30px] px-1.5 rounded-lg border text-[11px] font-semibold truncate transition-colors cursor-pointer ${
                          active
                            ? 'shadow-sm'
                            : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-200'
                        }`}
                      >
                        {char.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {(hud.devCharacterForms?.length ?? 0) > 1 && (() => {
                const forms = hud.devCharacterForms!;
                const currentForm =
                  forms.find((f) => f.id === hud.devCurrentFormId) ?? forms[0];
                return (
                  <div className="mt-2.5 pt-2 border-t border-slate-800">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide uppercase text-emerald-300">
                        <Repeat className="w-3.5 h-3.5 shrink-0" />
                        FORMA DO PERSONAGEM
                      </span>
                      <span className="text-[10px] font-semibold text-emerald-200 truncate max-w-[110px]">
                        {currentForm.label}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {forms.map((form) => {
                        const active = form.id === currentForm.id;
                        return (
                          <button
                            key={form.id}
                            type="button"
                            onClick={() =>
                              controllerRef.current?.switchDevCharacterForm(form.id)
                            }
                            className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                              active
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-200'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold truncate">
                                {form.label}
                              </div>
                              <div className="text-[9px] text-slate-400 truncate">
                                {form.subtitle}
                              </div>
                            </div>
                            {active ? (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/25 text-[9px] font-bold text-emerald-200 shrink-0">
                                <CheckCircle2 className="w-3 h-3" />
                                Ativa
                              </span>
                            ) : (
                              <span className="text-[9px] font-semibold text-slate-400 shrink-0">
                                Trocar
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {hud.character === 'taiga' && hud.taigaTigerForm && (() => {
                const tailCfg =
                  hud.devTigerTailPhysics ?? DEFAULT_TIGER_TAIL_PHYSICS_CONFIG;
                const sliderRows: Array<{
                  key: keyof typeof DEFAULT_TIGER_TAIL_PHYSICS_CONFIG;
                  label: string;
                  min: number;
                  max: number;
                  step: number;
                  decimals: number;
                }> = [
                  { key: 'intensity', label: 'Intensidade', min: 0, max: 2, step: 0.05, decimals: 2 },
                  { key: 'stiffness', label: 'Rigidez', min: 10, max: 90, step: 1, decimals: 0 },
                  { key: 'elasticity', label: 'Elasticidade', min: 0.1, max: 1.5, step: 0.05, decimals: 2 },
                  { key: 'damping', label: 'Amortecimento', min: 1.5, max: 14, step: 0.2, decimals: 1 },
                  { key: 'gravity', label: 'Gravidade', min: -0.5, max: 2.5, step: 0.05, decimals: 2 },
                ];
                return (
                  <div className="mt-2.5 pt-2 border-t border-slate-800">
                    <div className="flex items-center justify-between gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDevTailPhysicsOpen((v) => !v)}
                        className="flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
                      >
                        <Wind className="w-3.5 h-3.5 shrink-0" />
                        <span>Física da Cauda</span>
                        {devTailPhysicsOpen ? (
                          <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          controllerRef.current?.resetTigerTailPhysicsConfig()
                        }
                        title="Restaurar parâmetros padrão"
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[9px] font-semibold text-slate-300 cursor-pointer"
                      >
                        <RotateCcw className="w-2.5 h-2.5" />
                        Padrão
                      </button>
                    </div>
                    {devTailPhysicsOpen && (
                      <div className="mt-2 space-y-1.5">
                        {sliderRows.map((row) => {
                          const val = tailCfg[row.key];
                          return (
                            <label key={row.key} className="block">
                              <div className="flex items-center justify-between text-[10px] text-slate-300 mb-0.5">
                                <span>{row.label}</span>
                                <span className="font-mono text-amber-300">
                                  {val.toFixed(row.decimals)}
                                </span>
                              </div>
                              <input
                                type="range"
                                min={row.min}
                                max={row.max}
                                step={row.step}
                                value={val}
                                onChange={(e) =>
                                  controllerRef.current?.setTigerTailPhysicsConfig({
                                    [row.key]: Number(e.target.value),
                                  })
                                }
                                className="w-full h-1.5 accent-amber-400 cursor-pointer"
                              />
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              {(() => {
                const slimeCfg =
                  hud.devSlimeSoftBodyConfig ?? DEFAULT_SLIME_SOFT_BODY_CONFIG;
                const isGlobal = devSlimeRegion === 'global';
                const currentSet = isGlobal
                  ? slimeCfg.global
                  : slimeCfg.regions[devSlimeRegion];
                const slimeSliders: Array<{
                  key: keyof SlimeSoftBodyGlobalParams;
                  label: string;
                  min: number;
                  max: number;
                  step: number;
                  decimals: number;
                }> = isGlobal
                  ? [
                      { key: 'elasticity', label: 'Elasticidade', min: 0.1, max: 2.2, step: 0.05, decimals: 2 },
                      { key: 'viscosity', label: 'Viscosidade', min: 0.1, max: 2.5, step: 0.05, decimals: 2 },
                      { key: 'stiffness', label: 'Rigidez da massa', min: 10, max: 120, step: 1, decimals: 0 },
                      { key: 'gravity', label: 'Intensidade da gravidade', min: 0, max: 2.5, step: 0.05, decimals: 2 },
                      { key: 'surfaceTension', label: 'Tensão superficial', min: 0.1, max: 2.2, step: 0.05, decimals: 2 },
                      { key: 'recoverySpeed', label: 'Velocidade de recuperação', min: 0.2, max: 2.5, step: 0.05, decimals: 2 },
                      { key: 'oscillationIntensity', label: 'Intensidade das oscilações', min: 0, max: 2.2, step: 0.05, decimals: 2 },
                      { key: 'damping', label: 'Amortecimento', min: 1.5, max: 16, step: 0.2, decimals: 1 },
                      { key: 'accelSensitivity', label: 'Sensibilidade à aceleração', min: 0, max: 2.5, step: 0.05, decimals: 2 },
                      { key: 'impactIntensity', label: 'Deformação de impacto', min: 0, max: 2.5, step: 0.05, decimals: 2 },
                    ]
                  : [
                      { key: 'elasticity', label: 'Elasticidade (mult.)', min: 0.2, max: 2.2, step: 0.05, decimals: 2 },
                      { key: 'viscosity', label: 'Viscosidade (mult.)', min: 0.2, max: 2.2, step: 0.05, decimals: 2 },
                      { key: 'stiffness', label: 'Rigidez da massa (mult.)', min: 0.2, max: 2.2, step: 0.05, decimals: 2 },
                      { key: 'gravity', label: 'Gravidade (mult.)', min: 0, max: 2.2, step: 0.05, decimals: 2 },
                      { key: 'surfaceTension', label: 'Tensão superficial (mult.)', min: 0.2, max: 2.2, step: 0.05, decimals: 2 },
                      { key: 'recoverySpeed', label: 'Recuperação (mult.)', min: 0.2, max: 2.2, step: 0.05, decimals: 2 },
                      { key: 'oscillationIntensity', label: 'Oscilações (mult.)', min: 0, max: 2.2, step: 0.05, decimals: 2 },
                      { key: 'damping', label: 'Amortecimento (mult.)', min: 0.2, max: 2.2, step: 0.05, decimals: 2 },
                      { key: 'accelSensitivity', label: 'Sens. aceleração (mult.)', min: 0, max: 2.2, step: 0.05, decimals: 2 },
                      { key: 'impactIntensity', label: 'Deformação impacto (mult.)', min: 0, max: 2.2, step: 0.05, decimals: 2 },
                    ];

                return (
                  <div className="mt-2.5 pt-2 border-t border-slate-800">
                    <div className="flex items-center justify-between gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDevSlimePhysicsOpen((v) => !v)}
                        className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:text-emerald-200 cursor-pointer"
                      >
                        <Droplet className="w-3.5 h-3.5 shrink-0" />
                        <span>Física Gelatinosa — Slime</span>
                        {devSlimePhysicsOpen ? (
                          <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          controllerRef.current?.resetSlimeSoftBodyConfig()
                        }
                        title="Restaurar física padrão do Slime"
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[9px] font-semibold text-slate-300 cursor-pointer"
                      >
                        <RotateCcw className="w-2.5 h-2.5" />
                        Padrão
                      </button>
                    </div>
                    {devSlimePhysicsOpen && (
                      <div className="mt-2 space-y-2">
                        <div className="grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            onClick={() => setDevSlimeRegion('global')}
                            className={`col-span-2 min-h-[26px] px-2 rounded-lg border text-[10px] font-semibold transition-colors cursor-pointer ${
                              isGlobal
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-300'
                            }`}
                          >
                            Global (Massa Completa)
                          </button>
                          {SLIME_BODY_REGIONS.map((reg) => {
                            const active = devSlimeRegion === reg.id;
                            return (
                              <button
                                key={reg.id}
                                type="button"
                                onClick={() => setDevSlimeRegion(reg.id)}
                                className={`min-h-[26px] px-1.5 rounded-lg border text-[10px] font-semibold truncate transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                    : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-300'
                                }`}
                              >
                                {reg.label}
                              </button>
                            );
                          })}
                        </div>

                        <div className="space-y-1.5">
                          {slimeSliders.map((row) => {
                            const val = currentSet[row.key];
                            return (
                              <label key={`${devSlimeRegion}-${row.key}`} className="block">
                                <div className="flex items-center justify-between text-[10px] text-slate-300 mb-0.5">
                                  <span>{row.label}</span>
                                  <span className="font-mono text-emerald-300">
                                    {val.toFixed(row.decimals)}
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={row.min}
                                  max={row.max}
                                  step={row.step}
                                  value={val}
                                  onChange={(e) => {
                                    const numVal = Number(e.target.value);
                                    if (isGlobal) {
                                      controllerRef.current?.setSlimeSoftBodyConfig({
                                        global: { [row.key]: numVal },
                                      });
                                    } else {
                                      controllerRef.current?.setSlimeSoftBodyConfig({
                                        regions: {
                                          [devSlimeRegion]: { [row.key]: numVal },
                                        },
                                      });
                                    }
                                  }}
                                  className="w-full h-1.5 accent-emerald-400 cursor-pointer"
                                />
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="mt-2.5 pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDevBielAnimOpen((v) => !v)}
                    className="flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-sky-200 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5 shrink-0" />
                    <span>Animações do Biel</span>
                    {devBielAnimOpen ? (
                      <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                    )}
                  </button>
                  {hud.devBielAnim && (
                    <button
                      type="button"
                      onClick={() =>
                        controllerRef.current?.triggerDevBielAnimation(null)
                      }
                      className="px-2 py-0.5 rounded bg-rose-950/80 border border-rose-500/40 text-[10px] font-semibold text-rose-200 hover:bg-rose-900/80 cursor-pointer"
                    >
                      Parar
                    </button>
                  )}
                </div>

                {devBielAnimOpen && (
                  <div className="mt-2 space-y-2">
                    {BIEL_DEV_SHOWCASE_GROUPS.map((grp) => (
                      <div key={grp.title}>
                        <div className="text-[10px] font-semibold text-slate-400 mb-1">
                          {grp.title}
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          {grp.items.map((item) => {
                            const active = hud.devBielAnim === item.id;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() =>
                                  controllerRef.current?.triggerDevBielAnimation(
                                    item.id,
                                  )
                                }
                                className={`min-h-[28px] px-1.5 rounded-lg border text-[10px] font-semibold truncate transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                                    : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-200'
                                }`}
                              >
                                {item.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-2.5 pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDevFrancisAnimOpen((v) => !v)}
                    className="flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
                  >
                    <Hammer className="w-3.5 h-3.5 shrink-0" />
                    <span>Animações do Francis & Colosso</span>
                    {devFrancisAnimOpen ? (
                      <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                    )}
                  </button>
                  {hud.devFrancisAnim && (
                    <button
                      type="button"
                      onClick={() =>
                        controllerRef.current?.triggerDevFrancisAnimation(null)
                      }
                      className="px-2 py-0.5 rounded bg-rose-950/80 border border-rose-500/40 text-[10px] font-semibold text-rose-200 hover:bg-rose-900/80 cursor-pointer"
                    >
                      Parar
                    </button>
                  )}
                </div>

                {devFrancisAnimOpen && (
                  <div className="mt-2 space-y-2">
                    {FRANCIS_DEV_SHOWCASE_GROUPS.map((grp) => (
                      <div key={grp.title}>
                        <div className="text-[10px] font-semibold text-slate-400 mb-1">
                          {grp.title}
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          {grp.items.map((item) => {
                            const active = hud.devFrancisAnim === item.id;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() =>
                                  controllerRef.current?.triggerDevFrancisAnimation(
                                    item.id,
                                  )
                                }
                                className={`min-h-[28px] px-1.5 rounded-lg border text-[10px] font-semibold truncate transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                    : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-200'
                                }`}
                              >
                                {item.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => controllerRef.current?.resetDevEnemies()}
                  className="min-h-[34px] px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-medium text-sky-300 cursor-pointer transition-colors"
                >
                  Resetar Fila
                </button>
                <button
                  type="button"
                  onClick={() => controllerRef.current?.toggleDevEnemiesPassive()}
                  className={`min-h-[34px] px-2 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                    hud.devEnemiesPassive
                      ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                      : 'bg-rose-950/70 border-rose-500/40 text-rose-300'
                  }`}
                >
                  {hud.devEnemiesPassive ? 'IA: Passiva' : 'IA: Ativa'}
                </button>
                <button
                  type="button"
                  onClick={() => controllerRef.current?.toggleDevInvincible()}
                  className={`min-h-[34px] px-2 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                    hud.devInvincible
                      ? 'bg-amber-950/70 border-amber-500/40 text-amber-300'
                      : 'bg-slate-900 border-slate-800 text-slate-300'
                  }`}
                >
                  {hud.devInvincible ? 'Invencível: ON' : 'Invencível: OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => controllerRef.current?.addDevGold(1000)}
                  className="min-h-[34px] px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-medium text-amber-300 cursor-pointer transition-colors"
                >
                  +1000 Ouro
                </button>
                <button
                  type="button"
                  onClick={() => controllerRef.current?.healDevPlayer()}
                  className="col-span-2 min-h-[32px] px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-medium text-emerald-300 cursor-pointer transition-colors"
                >
                  Curar Vida Completa
                </button>
                <button
                  type="button"
                  onClick={() => controllerRef.current?.togglePvaDebug()}
                  className={`col-span-2 min-h-[32px] px-2 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors flex items-center justify-center gap-1.5 ${
                    hud.pvaDebug?.enabled
                      ? 'bg-cyan-950/80 border-cyan-400/50 text-cyan-200'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-cyan-300'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  {hud.pvaDebug?.enabled ? 'Depuração PVA: ON (F8)' : 'Depuração PVA: OFF (F8)'}
                </button>
              </div>
            </div>
          )}

          {/* Painel de Depuração PVA (visível apenas quando explicitamente ativado com F8) */}
          {hud.pvaDebug?.enabled && (
            <div className="pointer-events-auto absolute bottom-20 left-3 z-20 w-[min(330px,92%)] rounded-xl bg-slate-950/95 border border-cyan-500/45 p-3 shadow-2xl text-[11px] text-slate-200">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800">
                <span className="flex items-center gap-1.5 font-semibold text-cyan-300">
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  Depuração PVA (Visão NPC)
                </span>
                <button
                  type="button"
                  onClick={() => controllerRef.current?.setPvaDebugEnabled(false)}
                  className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] text-slate-300 hover:text-white cursor-pointer"
                >
                  Fechar (F8)
                </button>
              </div>

              <div className="mt-2 flex items-center gap-1">
                {(
                  [
                    ['day', 'Dia'],
                    ['dusk', 'Ocaso'],
                    ['night', 'Noite'],
                    ['storm', 'Neblina'],
                  ] as const
                ).map(([phase, label]) => (
                  <button
                    key={phase}
                    type="button"
                    onClick={() => controllerRef.current?.setPvaEnvironmentPreset(phase)}
                    className={`flex-1 py-1 rounded border text-[10px] font-medium cursor-pointer transition-colors ${
                      hud.pvaDebug?.dayPhase === phase
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                        : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                <span>
                  Luz Amb: {(hud.pvaDebug.ambientLight * 100).toFixed(0)}% · Neblina:{' '}
                  {(hud.pvaDebug.fogDensity * 100).toFixed(0)}%
                </span>
                <span>
                  Agentes: {hud.pvaDebug.totalAgents} · Raios: {hud.pvaDebug.activeRaychecksLastStep}
                </span>
              </div>

              {hud.pvaDebug.inspectedAgent ? (
                <div className="mt-2 pt-2 border-t border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-100 truncate">
                      {hud.pvaDebug.inspectedAgent.name}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-cyan-300">
                      {hud.pvaDebug.inspectedAgent.speciesLabel}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-300">
                    Conduta: <span className="text-amber-300">{hud.pvaDebug.inspectedAgent.behaviorIntent}</span> · Estado:{' '}
                    <span className="text-sky-300">{hud.pvaDebug.inspectedAgent.emotionalState}</span>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Vigília {(hud.pvaDebug.inspectedAgent.vigilance * 100).toFixed(0)}% · Distração{' '}
                    {(hud.pvaDebug.inspectedAgent.distraction * 100).toFixed(0)}%
                  </div>

                  {hud.pvaDebug.inspectedAgent.topPerceived.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <div className="text-[10px] font-semibold text-slate-400 uppercase">
                        Campo Visual
                      </div>
                      {hud.pvaDebug.inspectedAgent.topPerceived.map((item) => (
                        <div
                          key={item.entityId}
                          className="flex items-center justify-between gap-2 rounded bg-slate-900/90 px-2 py-1 text-[10px]"
                        >
                          <span className="truncate text-slate-100">
                            N{item.level} · {item.label}
                          </span>
                          <span className="font-mono-num shrink-0 text-cyan-300">
                            {(item.confidence * 100).toFixed(0)}% · {item.distance.toFixed(1)}m ({item.zone})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {hud.pvaDebug.inspectedAgent.topMemories.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <div className="text-[10px] font-semibold text-purple-300 uppercase">
                        Memória Visual
                      </div>
                      {hud.pvaDebug.inspectedAgent.topMemories.slice(0, 2).map((mem) => (
                        <div
                          key={mem.entityId}
                          className="flex items-center justify-between gap-2 rounded bg-slate-900/75 px-2 py-1 text-[10px]"
                        >
                          <span className="truncate text-slate-200">{mem.identity}</span>
                          <span className="font-mono-num shrink-0 text-purple-300">
                            {(mem.confidence * 100).toFixed(0)}% · {mem.timeSinceLastSeen.toFixed(1)}s
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-2 text-[10px] text-slate-400">
                  Aproxime-se de um NPC para inspecionar sua percepção.
                </div>
              )}
            </div>
          )}

          {/* Avisos contextuais abaixo do HUD esquerdo */}
          <div className="pointer-events-none absolute top-[88px] left-3 z-10 flex flex-col gap-1.5 max-w-[320px]">
            {isMobile && hud.activeBoss && (
              <div
                className={`rounded-lg bg-slate-950/90 border px-3 py-1.5 text-xs ${
                  hud.activeBoss.phase === 2
                    ? 'border-rose-500/60'
                    : 'border-amber-500/45'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-semibold flex items-center gap-1 truncate ${
                      hud.activeBoss.phase === 2
                        ? 'text-rose-300'
                        : 'text-amber-300'
                    }`}
                  >
                    <Skull className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{hud.activeBoss.name}</span>
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    {hud.activeBoss.phase === 2 && (
                      <span className="rounded bg-rose-500/20 border border-rose-400/50 px-1 text-[10px] font-semibold text-rose-200">
                        F2
                      </span>
                    )}
                    <span className="font-mono-num text-[11px] text-slate-300">
                      {hud.activeBoss.hp}/{hud.activeBoss.maxHp}
                    </span>
                  </div>
                </div>
                <div className="mt-1 h-1.5 w-full rounded bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full ${
                      hud.activeBoss.phase === 2 ? 'bg-rose-500' : 'bg-amber-500'
                    }`}
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(
                          100,
                          (hud.activeBoss.hp / hud.activeBoss.maxHp) * 100,
                        ),
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {bagFull && !hud.nearAltar && !hud.nearCityAltar && (
              <div className="rounded-lg bg-amber-950/90 border border-amber-700/70 px-3 py-1.5 text-xs text-amber-200 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                Mochila cheia. Siga a seta dourada até o ponto de retorno!
              </div>
            )}

            {hud.nearAltar && (
              <div className="rounded-lg bg-slate-950/90 border border-amber-500/40 px-3 py-1.5 text-xs text-amber-200">
                {isMobile
                  ? 'No Altar: drops são vendidos automaticamente.'
                  : 'No Altar: drops vendidos automaticamente · Pressione E para interagir'}
              </div>
            )}

            {hud.nearCityAltar && (
              <div className="pointer-events-auto rounded-lg bg-slate-950/95 border border-sky-500/55 px-3 py-2 text-xs text-slate-100 shadow-lg flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-semibold text-amber-300">
                    <Sparkles className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    Santuário da Cidade
                  </span>
                  {hud.returnPoint === 'cidade' && (
                    <span className="text-[10px] font-medium text-emerald-300">
                      Retorno Ativo ✓
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-slate-300">
                  {hud.returnPoint === 'cidade'
                    ? 'Aprimore habilidades e venda drops automaticamente aqui.'
                    : 'Interaja aqui para melhorar habilidades e definir a Cidade como novo ponto de retorno.'}
                </span>
                <button
                  type="button"
                  onClick={handleInteractCitySanctuary}
                  className="min-h-[34px] px-3 rounded-md bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  {hud.returnPoint === 'cidade'
                    ? isMobile
                      ? 'Abrir Melhorias'
                      : 'Abrir Melhorias (E)'
                    : isMobile
                      ? 'Aprimorar & Definir Retorno'
                      : 'Aprimorar & Definir Retorno (E)'}
                </button>
              </div>
            )}

            {hud.nearBarrier && !hud.zone2Unlocked && (
              <div className="pointer-events-auto rounded-lg bg-violet-950/95 border border-violet-500/60 px-3 py-2 text-xs text-violet-100 shadow-lg flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5 font-semibold text-violet-200">
                  <Lock className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                  <span>Barreira da Parte 2 (Ruínas)</span>
                </div>
                {!hud.zone1BossDefeated ? (
                  <span className="text-[11px] text-amber-200">
                    Derrote o Titã da Clareira (chefe da Parte 1) primeiro.
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleUnlockZone2}
                    disabled={hud.gold < hud.zone2UnlockCost}
                    className={`min-h-[36px] px-3 rounded-md text-xs font-semibold font-mono-num transition-colors ${
                      hud.gold >= hud.zone2UnlockCost
                        ? 'bg-violet-600 hover:bg-violet-500 text-white cursor-pointer'
                        : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {isMobile
                      ? `Liberar Parte 2 · ${hud.zone2UnlockCost} Ouro`
                      : `Liberar Parte 2 (E) · ${hud.zone2UnlockCost} Ouro`}
                  </button>
                )}
              </div>
            )}

            {hud.nearBarrier3 && hud.zone2Unlocked && !hud.zone3Unlocked && (
              <div className="pointer-events-auto rounded-lg bg-rose-950/95 border border-rose-500/60 px-3 py-2 text-xs text-rose-100 shadow-lg flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5 font-semibold text-rose-200">
                  <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span>Barreira da Parte 3 (Cidadela Abissal)</span>
                </div>
                {!hud.zone2BossDefeated ? (
                  <span className="text-[11px] text-amber-200">
                    Derrote o Senhor de Obsidiana (chefe da Parte 2) primeiro.
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleUnlockZone3}
                    disabled={hud.gold < hud.zone3UnlockCost}
                    className={`min-h-[36px] px-3 rounded-md text-xs font-semibold font-mono-num transition-colors ${
                      hud.gold >= hud.zone3UnlockCost
                        ? 'bg-rose-600 hover:bg-rose-500 text-white cursor-pointer'
                        : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {isMobile
                      ? `Liberar Parte 3 · ${hud.zone3UnlockCost} Ouro`
                      : `Liberar Parte 3 (E) · ${hud.zone3UnlockCost} Ouro`}
                  </button>
                )}
              </div>
            )}

            {hud.nearBarrier4 && hud.zone3Unlocked && !hud.zone4Unlocked && (
              <div className="pointer-events-auto rounded-lg bg-sky-950/95 border border-sky-500/60 px-3 py-2 text-xs text-sky-100 shadow-lg flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5 font-semibold text-sky-200">
                  <Lock className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span>Barreira da Parte 4 (Cidade Humana)</span>
                </div>
                {!hud.zone3BossDefeated ? (
                  <span className="text-[11px] text-amber-200">
                    Derrote o Monarca Abissal (chefe da Parte 3) primeiro.
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleUnlockZone4}
                    disabled={hud.gold < hud.zone4UnlockCost}
                    className={`min-h-[36px] px-3 rounded-md text-xs font-semibold font-mono-num transition-colors ${
                      hud.gold >= hud.zone4UnlockCost
                        ? 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                        : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {isMobile
                      ? `Liberar Parte 4 · ${hud.zone4UnlockCost} Ouro`
                      : `Liberar Parte 4 (E) · ${hud.zone4UnlockCost} Ouro`}
                  </button>
                )}
              </div>
            )}
            {hud.nearNpc && dialogueNpcId !== hud.nearNpc.id && (
              <div className="pointer-events-auto rounded-lg bg-slate-950/95 border border-amber-500/60 px-3 py-2 text-xs text-slate-100 shadow-lg flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-semibold text-amber-300">
                    <MessageSquare className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    {hud.nearNpc.name}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {hud.nearNpc.role}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-200 truncate">
                    {hud.nearNpc.questTitle}
                  </span>
                  {hud.nearNpc.stage === 'extra' && (
                    <span className="shrink-0 rounded bg-amber-500/20 border border-amber-400/50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                      Missão Extra
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num">
                  <span className="text-sky-300">
                    {hud.nearNpc.status === 'completed'
                      ? hud.nearNpc.bossDefeated
                        ? 'Todas concluídas'
                        : 'Aguardando chefe'
                      : `Progresso: ${hud.nearNpc.progress}/${hud.nearNpc.targetKills}`}
                  </span>
                  <span className="flex items-center gap-1 text-amber-300 font-semibold">
                    <Coins className="w-3 h-3 shrink-0" />+{hud.nearNpc.rewardGold} Ouro
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenNpcDialogue(hud.nearNpc!.id)}
                  className={`min-h-[34px] px-3 rounded-md text-xs font-semibold cursor-pointer transition-colors flex items-center justify-center gap-1.5 ${
                    hud.nearNpc.status === 'ready'
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                      : hud.nearNpc.status === 'available'
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isMobile
                      ? 'Conversar'
                      : hud.nearNpc.status === 'ready'
                        ? 'Entregar Missão (E)'
                        : hud.nearNpc.status === 'available'
                          ? 'Conversar (E)'
                          : 'Falar com NPC (E)'}
                  </span>
                </button>
              </div>
            )}
            {!hud.nearNpc &&
              hud.nearCityNpc &&
              cityDialogueNpcId !== hud.nearCityNpc.id && (
                <div className="pointer-events-auto rounded-lg bg-slate-950/95 border border-sky-500/60 px-3 py-2 text-xs text-slate-100 shadow-lg flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-semibold text-sky-300">
                      <MessageSquare className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      {hud.nearCityNpc.name}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {hud.nearCityNpc.role}
                    </span>
                  </div>
                  {hud.nearCityNpc.hasService &&
                    hud.nearCityNpc.serviceLabel && (
                      <div className="text-[11px] text-amber-300 font-medium truncate">
                        {hud.nearCityNpc.serviceLabel}
                      </div>
                    )}
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenCityNpcDialogue(hud.nearCityNpc!.id)
                    }
                    className="min-h-[34px] px-3 rounded-md text-xs font-semibold cursor-pointer transition-colors flex items-center justify-center gap-1.5 bg-sky-600 hover:bg-sky-500 text-white"
                  >
                    <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                    <span>{isMobile ? 'Conversar' : 'Conversar (E)'}</span>
                  </button>
                </div>
              )}

            {hud.activeInterior && (
              <div className="pointer-events-auto rounded-lg bg-slate-950/95 border border-amber-500/55 px-3 py-2 text-xs text-slate-100 shadow-lg flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-semibold text-amber-300">
                    <DoorOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    {hud.activeInterior.name}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {hud.activeInterior.residentsCount > 0
                      ? `${hud.activeInterior.residentsCount} morador(es) aqui`
                      : 'Vazio agora'}
                  </span>
                </div>
                <span className="text-[11px] text-slate-300">
                  {hud.activeInterior.nearExitDoor
                    ? isMobile
                      ? 'Na porta de saída.'
                      : 'Na porta de saída · Pressione E para sair'
                    : 'Aproxime-se da porta sul ou use o botão abaixo para sair.'}
                </span>
                <button
                  type="button"
                  onClick={() => controllerRef.current?.exitBuildingInterior()}
                  className={`min-h-[34px] px-3 rounded-md text-xs font-semibold cursor-pointer transition-colors flex items-center justify-center gap-1.5 ${
                    hud.activeInterior.nearExitDoor
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700'
                  }`}
                >
                  <DoorOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {hud.activeInterior.nearExitDoor && !isMobile
                      ? 'Sair para a Cidade (E)'
                      : 'Sair para a Cidade'}
                  </span>
                </button>
              </div>
            )}

            {hud.activeSewer && (
              <div className="pointer-events-auto rounded-lg bg-slate-950/95 border border-teal-500/55 px-3 py-2 text-xs text-slate-100 shadow-lg flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-semibold text-teal-300">
                    <DoorOpen className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                    {hud.activeSewer.name}
                  </span>
                  <span className="text-[10px] text-slate-400">Subsolo</span>
                </div>
                <span className="text-[11px] text-slate-300">
                  {hud.activeSewer.nearExit
                    ? isMobile
                      ? 'Na escada de saída.'
                      : 'Na escada de saída · Pressione E para subir'
                    : 'Aproxime-se da escada sul ou use o botão abaixo para subir.'}
                </span>
                <button
                  type="button"
                  onClick={() => controllerRef.current?.exitSewer()}
                  className={`min-h-[34px] px-3 rounded-md text-xs font-semibold cursor-pointer transition-colors flex items-center justify-center gap-1.5 ${
                    hud.activeSewer.nearExit
                      ? 'bg-teal-500 hover:bg-teal-400 text-slate-950'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700'
                  }`}
                >
                  <DoorOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {hud.activeSewer.nearExit && !isMobile
                      ? 'Subir para a Cidade (E)'
                      : 'Subir para a Cidade'}
                  </span>
                </button>
              </div>
            )}

            {!hud.activeInterior && !hud.activeSewer && hud.nearSewerEntrance && (
              <div className="pointer-events-auto rounded-lg bg-slate-950/95 border border-teal-500/60 px-3 py-2 text-xs text-slate-100 shadow-lg flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-semibold text-teal-300">
                    <DoorOpen className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                    Entrada do Esgoto
                  </span>
                </div>
                <span className="text-[11px] text-slate-300">
                  Acesso subterrâneo ao Esgoto da Cidade.
                </span>
                <button
                  type="button"
                  onClick={() => controllerRef.current?.enterSewer()}
                  className="min-h-[34px] px-3 rounded-md text-xs font-semibold cursor-pointer transition-colors flex items-center justify-center gap-1.5 bg-teal-500 hover:bg-teal-400 text-slate-950"
                >
                  <DoorOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>{isMobile ? 'Descer ao Esgoto' : 'Entrar no Esgoto (E)'}</span>
                </button>
              </div>
            )}

            {!hud.activeInterior && !hud.activeSewer && hud.nearDoor && (
              <div className="pointer-events-auto rounded-lg bg-slate-950/95 border border-amber-500/60 px-3 py-2 text-xs text-slate-100 shadow-lg flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-semibold text-amber-300">
                    <DoorOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    {hud.nearDoor.name}
                  </span>
                </div>
                {hud.nearDoor.residents.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {hud.nearDoor.residents.map((res) => (
                      <span
                        key={res.id}
                        className={`rounded px-1.5 py-0.5 text-[10px] border ${
                          res.atHome
                            ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-200'
                            : 'bg-slate-900 border-slate-700 text-slate-300'
                        }`}
                      >
                        {res.name} · {res.atHome ? 'Em casa' : 'Na cidade'}
                      </span>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() =>
                    controllerRef.current?.enterBuildingDoor(
                      hud.nearDoor!.buildingId,
                    )
                  }
                  className="min-h-[34px] px-3 rounded-md text-xs font-semibold cursor-pointer transition-colors flex items-center justify-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950"
                >
                  <DoorOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>{isMobile ? 'Entrar' : 'Entrar (E)'}</span>
                </button>
              </div>
            )}

            {!hud.activeInterior && hud.nearChest && (
              <div className="pointer-events-auto rounded-lg bg-slate-950/95 border border-amber-500/60 px-3 py-2 text-xs text-slate-100 shadow-lg flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-semibold text-amber-300">
                    <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    Baú de Tesouro · Nível {hud.nearChest.tier}
                  </span>
                </div>
                <span className="text-[11px] text-slate-300">
                  {hud.nearChest.ready
                    ? 'Contém ouro e espólios raros (escalados com Descoberta).'
                    : `Baú já saqueado. Reaparece em ${hud.nearChest.cooldown.toFixed(0)}s.`}
                </span>
                <button
                  type="button"
                  disabled={!hud.nearChest.ready}
                  onClick={() => controllerRef.current?.tryContextInteract()}
                  className={`min-h-[34px] px-3 rounded-md text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                    hud.nearChest.ready
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Coins className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {hud.nearChest.ready
                      ? isMobile
                        ? 'Abrir Baú'
                        : 'Abrir Baú (E)'
                      : `Recarregando ${hud.nearChest.cooldown.toFixed(0)}s`}
                  </span>
                </button>
              </div>
            )}

            {trackedQuests.filter((q) => q.npcId !== hud.nearNpc?.id).length > 0 && (
              <div className="rounded-lg bg-slate-950/90 border border-slate-800 px-3 py-2 text-xs text-slate-200 flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                  <ScrollText className="w-3.5 h-3.5 shrink-0" />
                  <span>Missões Ativas</span>
                </div>
                {trackedQuests
                  .filter((q) => q.npcId !== hud.nearNpc?.id)
                  .map(({ npcId, def, view }) => {
                    const isReady = view.status === 'ready';
                    return (
                      <div
                        key={npcId}
                        className="flex items-center justify-between gap-2 text-[11px] border-t border-slate-800/80 pt-1"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-slate-100 truncate">
                              {view.questTitle}
                            </span>
                            {view.stage === 'extra' && (
                              <span className="shrink-0 text-[9px] font-semibold text-amber-300 bg-amber-500/15 border border-amber-500/40 rounded px-1">
                                Extra
                              </span>
                            )}
                          </div>
                          <div
                            className={
                              isReady ? 'text-emerald-300 font-medium' : 'text-slate-400'
                            }
                          >
                            {isReady
                              ? `Volte a ${def.name} (+${view.rewardGold} ouro)`
                              : `Parte ${def.zone} · ${view.progress}/${view.targetKills}`}
                          </div>
                        </div>
                        <span
                          className={`font-mono-num shrink-0 px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                            isReady
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                              : 'bg-slate-900 text-amber-300 border border-slate-800'
                          }`}
                        >
                          +{view.rewardGold}
                        </span>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>

          {/* Caixa de Diálogo do NPC com Retratos 3D e Animação */}
          {activeDialogue && (
            <div
              className={`dialogue-panel-enter pointer-events-auto fixed left-1/2 z-30 w-[min(740px,95vw)] rounded-2xl bg-slate-950/95 border border-amber-500/60 shadow-2xl p-3 sm:p-4 text-slate-100 flex flex-col gap-2.5 ${
                isMobile ? 'bottom-2.5' : 'bottom-20'
              }`}
            >
              <div className="flex items-stretch gap-2.5 sm:gap-3.5">
                {/* Foto 3D do Herói */}
                <div className="w-20 sm:w-28 shrink-0 flex flex-col rounded-xl overflow-hidden border-2 bg-slate-900/95 shadow-lg transition-shadow"
                  style={{ borderColor: charProfile.accentHex }}
                >
                  <DialoguePortrait3D
                    subject={{ kind: 'hero', character: hud.character }}
                    facing="right"
                    speaking={!isDialogueTyping}
                    proPixelizer={proPixelizer}
                    className="w-full h-24 sm:h-32"
                  />
                  <div className="px-1.5 py-1 bg-slate-950/95 border-t border-slate-800 text-center">
                    <div
                      className="text-[11px] font-semibold truncate"
                      style={{ color: charProfile.accentHex }}
                    >
                      {charProfile.name}
                    </div>
                    <div className="text-[9px] text-slate-400 truncate">
                      Você
                    </div>
                  </div>
                </div>

                {/* Centro: Cabeçalho, Fala Animada e Cartão da Missão */}
                <div className="flex-1 min-w-0 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-6 h-6 rounded-lg flex items-center justify-center border border-slate-700 bg-slate-900 shrink-0"
                        style={{ color: activeDialogue.def.accentColor }}
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-amber-300 truncate">
                            {activeDialogue.def.name}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {activeDialogue.def.role} · Parte {activeDialogue.def.zone}
                          </span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDialogueNpcId(null)}
                      aria-label="Fechar diálogo"
                      className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 cursor-pointer transition-colors shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Balão de Fala Animado do NPC */}
                  <div
                    key={activeDialogueKey}
                    onClick={() => {
                      if (isDialogueTyping) {
                        setTypedCharCount(activeDialogueText.length);
                      }
                    }}
                    title={isDialogueTyping ? 'Clique para mostrar tudo' : undefined}
                    className={`dialogue-line-enter rounded-lg bg-slate-900/95 border border-slate-800 px-3.5 py-2.5 min-h-[68px] flex flex-col justify-between ${
                      isDialogueTyping ? 'cursor-pointer' : ''
                    }`}
                  >
                    <p className="text-xs sm:text-[13px] text-slate-100 leading-relaxed">
                      “{visibleDialogueText}
                      {isDialogueTyping ? (
                        <span
                          aria-hidden="true"
                          className="dialogue-cursor-blink inline-block w-1.5 h-3.5 ml-0.5 align-middle bg-amber-400 rounded-xs"
                        />
                      ) : (
                        '”'
                      )}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono-num text-slate-400">
                      <span>
                        {isDialogueTyping ? 'Falando...' : ''}
                      </span>
                      {activeDialogue.view.dialogueLines.length > 1 && (
                        <span>
                          Diálogo {activeDialogue.safeIdx + 1} /{' '}
                          {activeDialogue.view.dialogueLines.length}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Cartão da Missão dentro do Diálogo */}
                  <div className="rounded-lg bg-slate-900/60 border border-slate-800/90 px-3 py-2 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <ScrollText className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span className="text-xs font-semibold text-slate-100 truncate">
                          {activeDialogue.view.questTitle}
                        </span>
                        {activeDialogue.view.stage === 'extra' && (
                          <span className="shrink-0 rounded bg-amber-500/20 border border-amber-400/50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                            Missão Extra
                          </span>
                        )}
                      </div>
                      <span className="flex items-center gap-1 text-[11px] font-mono-num text-amber-300 font-semibold shrink-0">
                        <Coins className="w-3 h-3 shrink-0" />+
                        {activeDialogue.view.rewardGold} Ouro
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">
                      {activeDialogue.view.questDescription}
                    </p>
                    {activeDialogue.view.stage === 'main' &&
                    activeDialogue.view.status === 'completed' &&
                    !activeDialogue.bossDefeated ? (
                      <div className="mt-0.5 text-[11px] text-amber-300">
                        Derrote <strong>{activeDialogue.def.bossName}</strong> (chefe da
                        Parte {activeDialogue.def.zone}) para desbloquear a Missão Extra!
                      </div>
                    ) : (
                      <div className="mt-0.5 flex items-center justify-between text-[11px] font-mono-num">
                        <span className="text-sky-300">
                          Progresso: {activeDialogue.view.progress}/
                          {activeDialogue.view.targetKills}
                        </span>
                        <span
                          className={
                            activeDialogue.view.status === 'completed'
                              ? 'text-emerald-300 font-semibold'
                              : activeDialogue.view.status === 'ready'
                                ? 'text-emerald-300 font-semibold'
                                : activeDialogue.view.status === 'active'
                                  ? 'text-sky-300'
                                  : 'text-amber-300'
                          }
                        >
                          {activeDialogue.view.status === 'completed' ? (
                            <span className="inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              Concluída
                            </span>
                          ) : activeDialogue.view.status === 'ready' ? (
                            'Pronta para entregar'
                          ) : activeDialogue.view.status === 'active' ? (
                            'Em andamento'
                          ) : (
                            'Disponível'
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Foto 3D do NPC */}
                <div
                  className={`w-20 sm:w-28 shrink-0 flex flex-col rounded-xl overflow-hidden border-2 bg-slate-900/95 shadow-lg transition-shadow ${
                    isDialogueTyping ? 'portrait-speak-pulse' : ''
                  }`}
                  style={{ borderColor: activeDialogue.def.accentColor }}
                >
                  <DialoguePortrait3D
                    subject={{ kind: 'npc', npcId: activeDialogue.def.id }}
                    facing="left"
                    speaking={isDialogueTyping}
                    proPixelizer={proPixelizer}
                    className="w-full h-24 sm:h-32"
                  />
                  <div className="px-1.5 py-1 bg-slate-950/95 border-t border-slate-800 text-center">
                    <div
                      className="text-[11px] font-semibold truncate"
                      style={{ color: activeDialogue.def.accentColor }}
                    >
                      {activeDialogue.def.name}
                    </div>
                    <div className="text-[9px] text-slate-400 truncate">
                      Missões · P{activeDialogue.def.zone}
                    </div>
                  </div>
                </div>
              </div>

              {/* Botões do Diálogo */}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDialogueNpcId(null)}
                  className="min-h-[34px] px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-300 cursor-pointer transition-colors"
                >
                  {isMobile ? 'Fechar' : 'Fechar (Esc)'}
                </button>

                {activeDialogue.safeIdx <
                activeDialogue.view.dialogueLines.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setDialogueLineIdx((idx) => idx + 1)}
                    className="min-h-[34px] px-3.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1"
                  >
                    <span>{isMobile ? 'Continuar' : 'Continuar (E)'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                ) : activeDialogue.view.status === 'available' ? (
                  <button
                    type="button"
                    onClick={() =>
                      handleConfirmNpcDialogueAction(
                        activeDialogue.def.id,
                        activeDialogue.view.stage,
                        activeDialogue.view.status,
                        activeDialogue.bossDefeated,
                      )
                    }
                    className="min-h-[34px] px-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    {activeDialogue.view.stage === 'extra'
                      ? isMobile
                        ? 'Aceitar Missão Extra'
                        : 'Aceitar Missão Extra (E)'
                      : isMobile
                        ? 'Aceitar Missão'
                        : 'Aceitar Missão (E)'}
                  </button>
                ) : activeDialogue.view.status === 'ready' ? (
                  <button
                    type="button"
                    onClick={() =>
                      handleConfirmNpcDialogueAction(
                        activeDialogue.def.id,
                        activeDialogue.view.stage,
                        activeDialogue.view.status,
                        activeDialogue.bossDefeated,
                      )
                    }
                    className="min-h-[34px] px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    {isMobile
                      ? `Concluir · +${activeDialogue.view.rewardGold} Ouro`
                      : `Concluir (E) · +${activeDialogue.view.rewardGold} Ouro`}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setDialogueNpcId(null)}
                    className="min-h-[34px] px-3.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    {isMobile ? 'Entendido' : 'Entendido (E)'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Caixa de Diálogo Interativo dos NPCs da Cidade */}
          {activeCityDialogue && (
            <div
              className={`dialogue-panel-enter pointer-events-auto fixed left-1/2 z-30 w-[min(760px,95vw)] rounded-2xl bg-slate-950/95 border border-sky-500/60 shadow-2xl p-3 sm:p-4 text-slate-100 flex flex-col gap-2.5 ${
                isMobile ? 'bottom-2.5' : 'bottom-20'
              }`}
            >
              <div className="flex items-stretch gap-2.5 sm:gap-3.5">
                {/* Foto 3D do Herói */}
                <div
                  className="w-20 sm:w-28 shrink-0 flex flex-col rounded-xl overflow-hidden border-2 bg-slate-900/95 shadow-lg transition-shadow"
                  style={{ borderColor: charProfile.accentHex }}
                >
                  <DialoguePortrait3D
                    subject={{ kind: 'hero', character: hud.character }}
                    facing="right"
                    speaking={!isCityDialogueTyping}
                    proPixelizer={proPixelizer}
                    className="w-full h-24 sm:h-32"
                  />
                  <div className="px-1.5 py-1 bg-slate-950/95 border-t border-slate-800 text-center">
                    <div
                      className="text-[11px] font-semibold truncate"
                      style={{ color: charProfile.accentHex }}
                    >
                      {charProfile.name}
                    </div>
                    <div className="text-[9px] text-slate-400 truncate">
                      Você
                    </div>
                  </div>
                </div>

                {/* Centro: Cabeçalho, Balão de Fala, Tópicos e Serviço */}
                <div className="flex-1 min-w-0 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-6 h-6 rounded-lg flex items-center justify-center border border-slate-700 bg-slate-900 shrink-0"
                        style={{
                          color: activeCityDialogue.profile.accentColor,
                        }}
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-sky-300 truncate">
                            {activeCityDialogue.profile.name}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {activeCityDialogue.profile.role} · Cidade Humana
                          </span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCityDialogueNpcId(null)}
                      aria-label="Fechar conversa"
                      className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 cursor-pointer transition-colors shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Balão de Fala Animado */}
                  <div
                    key={activeCityDialogueKey}
                    onClick={() => {
                      if (isCityDialogueTyping) {
                        setCityTypedCharCount(activeCityDialogueText.length);
                      }
                    }}
                    title={
                      isCityDialogueTyping
                        ? 'Clique para mostrar tudo'
                        : undefined
                    }
                    className={`dialogue-line-enter rounded-lg bg-slate-900/95 border border-slate-800 px-3.5 py-2.5 min-h-[64px] flex flex-col justify-between ${
                      isCityDialogueTyping ? 'cursor-pointer' : ''
                    }`}
                  >
                    <p className="text-xs sm:text-[13px] text-slate-100 leading-relaxed">
                      “{visibleCityDialogueText}
                      {isCityDialogueTyping ? (
                        <span
                          aria-hidden="true"
                          className="dialogue-cursor-blink inline-block w-1.5 h-3.5 ml-0.5 align-middle bg-sky-400 rounded-xs"
                        />
                      ) : (
                        '”'
                      )}
                    </p>
                    <div className="mt-1 flex items-center justify-between text-[10px] font-mono-num text-slate-400">
                      <span>{isCityDialogueTyping ? 'Falando...' : ''}</span>
                      {cityDialogueTopicIdx === null &&
                        cityDialogueFeedback === null &&
                        activeCityDialogue.profile.greeting.length > 1 && (
                          <span>
                            Fala {activeCityDialogue.safeIdx + 1} /{' '}
                            {activeCityDialogue.profile.greeting.length}
                          </span>
                        )}
                    </div>
                  </div>

                  {/* Tópicos de Conversa Interativos */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {activeCityDialogue.profile.topics.map((topic, idx) => {
                      const active =
                        cityDialogueTopicIdx === idx &&
                        cityDialogueFeedback === null;
                      return (
                        <button
                          key={topic.label}
                          type="button"
                          onClick={() => handleSelectCityTopic(idx)}
                          className={`min-h-[32px] px-2.5 py-1 rounded-lg border text-left text-[11px] font-medium cursor-pointer transition-colors flex items-center justify-between gap-1.5 ${
                            active
                              ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                              : 'bg-slate-900/80 hover:bg-slate-800 border-slate-800 text-slate-300'
                          }`}
                        >
                          <span className="truncate">{topic.label}</span>
                          <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-75" />
                        </button>
                      );
                    })}
                  </div>

                  {/* Ação de Serviço do NPC (Cura, Mercado, Fonte, Melhorias, Grimório) */}
                  {activeCityDialogue.profile.service && (
                    <button
                      type="button"
                      onClick={() =>
                        handleCityNpcService(activeCityDialogue.profile.id)
                      }
                      className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors flex items-center justify-center gap-2 ${
                        activeCityDialogue.profile.service.kind === 'sell_drops'
                          ? hud.carriedDrops.length > 0
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                          : activeCityDialogue.profile.service.kind ===
                              'fountain_wish'
                            ? 'bg-sky-600 hover:bg-sky-500 text-white'
                            : activeCityDialogue.profile.service.kind ===
                                  'open_upgrades' ||
                                activeCityDialogue.profile.service.kind ===
                                  'open_skills'
                              ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                              : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      }`}
                    >
                      {activeCityDialogue.profile.service.kind ===
                      'sell_drops' ? (
                        <Coins className="w-3.5 h-3.5 shrink-0" />
                      ) : activeCityDialogue.profile.service.kind ===
                        'fountain_wish' ? (
                        <Droplet className="w-3.5 h-3.5 shrink-0" />
                      ) : activeCityDialogue.profile.service.kind ===
                          'open_upgrades' ||
                        activeCityDialogue.profile.service.kind ===
                          'open_skills' ? (
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Heart className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>
                        {activeCityDialogue.profile.service.kind === 'sell_drops'
                          ? hud.carriedDrops.length > 0
                            ? `${activeCityDialogue.profile.service.buttonLabel} (${hud.carriedDrops.length} · +${hud.carryValue} Ouro)`
                            : `${activeCityDialogue.profile.service.buttonLabel} (Mochila vazia)`
                          : activeCityDialogue.profile.service.buttonLabel}
                      </span>
                    </button>
                  )}
                </div>

                {/* Foto 3D do Morador da Cidade */}
                <div
                  className={`w-20 sm:w-28 shrink-0 flex flex-col rounded-xl overflow-hidden border-2 bg-slate-900/95 shadow-lg transition-shadow ${
                    isCityDialogueTyping ? 'portrait-speak-pulse' : ''
                  }`}
                  style={{
                    borderColor: activeCityDialogue.profile.accentColor,
                  }}
                >
                  <DialoguePortrait3D
                    subject={{
                      kind: 'cityNpc',
                      cityNpcId: activeCityDialogue.profile.id,
                    }}
                    facing="left"
                    speaking={isCityDialogueTyping}
                    proPixelizer={proPixelizer}
                    className="w-full h-24 sm:h-32"
                  />
                  <div className="px-1.5 py-1 bg-slate-950/95 border-t border-slate-800 text-center">
                    <div
                      className="text-[11px] font-semibold truncate"
                      style={{
                        color: activeCityDialogue.profile.accentColor,
                      }}
                    >
                      {activeCityDialogue.profile.name}
                    </div>
                    <div className="text-[9px] text-slate-400 truncate">
                      Cidade Humana
                    </div>
                  </div>
                </div>
              </div>

              {/* Rodapé do Diálogo da Cidade */}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCityDialogueNpcId(null)}
                  className="min-h-[34px] px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-300 cursor-pointer transition-colors"
                >
                  {isMobile ? 'Fechar' : 'Fechar (Esc)'}
                </button>
                {cityDialogueTopicIdx === null &&
                cityDialogueFeedback === null &&
                activeCityDialogue.safeIdx <
                  activeCityDialogue.profile.greeting.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCityDialogueLineIdx((idx) => idx + 1)}
                    className="min-h-[34px] px-3.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1"
                  >
                    <span>{isMobile ? 'Continuar' : 'Continuar (E)'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCityDialogueNpcId(null)}
                    className="min-h-[34px] px-3.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    {isMobile ? 'Encerrar' : 'Encerrar (E)'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Notificação transitória */}
          {notice && (
            <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-20">
              <div
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium border shadow-lg ${
                  notice.tone === 'gold'
                    ? 'bg-amber-950/95 border-amber-600 text-amber-200'
                    : notice.tone === 'unlock'
                      ? 'bg-violet-950/95 border-violet-500 text-violet-100'
                      : notice.tone === 'warn'
                        ? 'bg-rose-950/95 border-rose-700 text-rose-200'
                        : 'bg-slate-950/95 border-slate-700 text-slate-200'
                }`}
              >
                {notice.text}
              </div>
            </div>
          )}

          {/* Gaveta de Melhorias e Aba de Habilidades */}
          {drawerTab !== null && (
            <div
              className={
                isMobile
                  ? 'pointer-events-none absolute inset-2 z-30 flex items-center justify-center'
                  : 'pointer-events-auto fixed bottom-20 left-1/2 -translate-x-1/2 w-[min(860px,94%)] z-30 rounded-xl bg-slate-950/95 border border-slate-800 p-4 shadow-2xl max-h-[76%] overflow-y-auto'
              }
            >
              <div
                className={
                  isMobile
                    ? 'pointer-events-auto w-full max-w-[820px] max-h-full overflow-y-auto rounded-xl bg-slate-950/95 border border-slate-800 p-3 shadow-2xl'
                    : ''
                }
              >
                {/* Cabeçalho com Abas */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setDrawerTab('melhorias')}
                    className={`min-h-[36px] px-3.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      drawerTab === 'melhorias'
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Melhorias
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawerTab('habilidades')}
                    className={`min-h-[36px] px-3.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      drawerTab === 'habilidades'
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Habilidades
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDrawerTab(null)}
                    className="min-h-[36px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
                  >
                    Fechar
                  </button>
                </div>
              </div>

              {/* Conteúdo da Aba: Melhorias */}
              {drawerTab === 'melhorias' && (
                <>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                    <span>
                      {charProfile.name} ({charProfile.species}) · Dano{' '}
                      {hud.damage} · Cadência {hud.fireRate}/s · Velocidade{' '}
                      {hud.speed} · Derrotados {hud.totalKills}
                    </span>
                    <span className="text-[11px] text-slate-300">
                      Chefe P1:{' '}
                      <strong
                        className={
                          hud.zone1BossDefeated
                            ? 'text-emerald-400'
                            : 'text-amber-300'
                        }
                      >
                        {hud.zone1BossDefeated ? 'Derrotado' : 'Ativo'}
                      </strong>{' '}
                      · Chefe P2:{' '}
                      <strong
                        className={
                          hud.zone2BossDefeated
                            ? 'text-emerald-400'
                            : 'text-rose-300'
                        }
                      >
                        {hud.zone2BossDefeated ? 'Derrotado' : 'Ativo'}
                      </strong>{' '}
                      · Chefe P3:{' '}
                      <strong
                        className={
                          hud.zone3BossDefeated
                            ? 'text-emerald-400'
                            : 'text-sky-300'
                        }
                      >
                        {hud.zone3BossDefeated ? 'Derrotado' : 'Ativo'}
                      </strong>
                      {hud.endgameUnlocked && (
                        <>
                          {' '}
                          ·{' '}
                          <span className="inline-flex items-center rounded bg-violet-500/20 border border-violet-400/50 px-1.5 py-0.5 text-[10px] font-semibold text-violet-200">
                            Pós-Jogo · Ascensão Nv.{' '}
                            {Math.max(1, hud.endgameBossTier ?? 1)}
                          </span>
                        </>
                      )}
                    </span>
                  </div>

                  {/* Loja e Equipamento de Habilidades do Herói (Local de Melhorias) */}
                  <div className="mt-2.5 rounded-xl bg-slate-900/75 border border-slate-800 p-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">
                          Habilidades de {charProfile.name}
                        </span>
                        <span
                          className={`text-[11px] font-medium ${
                            atUpgradeLocation
                              ? 'text-emerald-400'
                              : 'text-amber-300'
                          }`}
                        >
                          {atUpgradeLocation
                            ? 'No local de melhorias · Compra liberada'
                            : 'Vá ao Altar ou Santuário para comprar'}
                        </span>
                      </div>
                      <span className="font-mono-num text-[11px] text-sky-300">
                        Equipadas: {equippedSkills.length}/{MAX_EQUIPPED_SKILLS}
                      </span>
                    </div>

                    {hud.character === 'biel' && (
                      <div className="mb-2.5 rounded-lg bg-slate-950/90 border border-violet-500/40 p-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-300">
                            <BookOpen className="w-3.5 h-3.5 shrink-0" />
                            Passiva · {BIEL_PASSIVE_META.name}
                          </span>
                          <span className="text-[10px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 rounded">
                            Sempre Ativa (não equipável)
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-slate-300">
                          {BIEL_PASSIVE_META.summary}
                        </p>
                      </div>
                    )}

                    {hud.character === 'francis' && (
                      <div className="mb-2.5 rounded-lg bg-slate-950/90 border border-amber-500/45 p-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                            <Mountain className="w-3.5 h-3.5 shrink-0" />
                            Passiva · {FRANCIS_PASSIVE_META.name}
                          </span>
                          <span className="text-[10px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 rounded">
                            Sempre Ativa (não equipável)
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-slate-300">
                          {FRANCIS_PASSIVE_META.summary}
                        </p>
                      </div>
                    )}

                    {hud.character === 'martins' && (
                      <div className="mb-2.5 rounded-lg bg-slate-950/90 border border-amber-500/45 p-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                            <Zap className="w-3.5 h-3.5 shrink-0" />
                            Passiva · {MARTINS_PASSIVE_META.name}
                          </span>
                          <span className="text-[10px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 rounded">
                            Sempre Ativa (não equipável)
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-slate-300">
                          {MARTINS_PASSIVE_META.summary}
                        </p>
                      </div>
                    )}

                    {hud.character === 'taiga' && (
                      <div className="mb-2.5 rounded-lg bg-slate-950/90 border border-orange-500/45 p-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-300">
                            <Flame className="w-3.5 h-3.5 shrink-0" />
                            Passiva · {TAIGA_PASSIVE_META.name}
                          </span>
                          <span className="text-[10px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 rounded">
                            Sempre Ativa (não equipável)
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-slate-300">
                          {TAIGA_PASSIVE_META.summary}
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                      {BIEL_SKILL_ORDER.map((skillId) => {
                        const meta = getEffectiveHeroSkillMeta(
                          hud.character,
                          skillId,
                          Boolean(hud.francisColossus?.active),
                          Boolean(hud.taigaTigerForm),
                        );
                        const vis = getBielSkillVisual(
                          skillId,
                          hud.character,
                          Boolean(hud.taigaTigerForm),
                        );
                        const isUnlocked = unlockedSkills.includes(skillId);
                        const slotIdx = equippedSkills.indexOf(skillId);
                        const isEquipped = slotIdx >= 0;
                        const canBuy =
                          atUpgradeLocation && hud.gold >= meta.cost;
                        const canEquip =
                          isUnlocked &&
                          !isEquipped &&
                          equippedSkills.length < MAX_EQUIPPED_SKILLS;

                        return (
                          <div
                            key={skillId}
                            className="rounded-lg bg-slate-950/85 border border-slate-800 p-2.5 flex flex-col justify-between gap-2"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
                                  {vis.icon}
                                  {meta.name}
                                </span>
                                {isEquipped ? (
                                  <span className="font-mono-num text-[10px] font-bold text-emerald-300">
                                    Espaço {slotIdx + 1}
                                  </span>
                                ) : isUnlocked ? (
                                  <span className="text-[10px] text-slate-400">
                                    Comprada
                                  </span>
                                ) : (
                                  <span className="font-mono-num text-[10px] text-amber-300">
                                    {meta.cost} ouro
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-[11px] leading-snug text-slate-400">
                                {meta.description}
                              </p>
                            </div>

                            {isUnlocked ? (
                              <button
                                type="button"
                                onClick={() => handleToggleEquipSkill(skillId)}
                                disabled={!isEquipped && !canEquip}
                                className={`w-full min-h-[34px] px-2.5 rounded-md text-xs font-semibold transition-colors ${
                                  isEquipped
                                    ? 'bg-emerald-700/80 hover:bg-rose-600/85 text-white cursor-pointer'
                                    : canEquip
                                      ? 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                }`}
                              >
                                {isEquipped
                                  ? `Espaço ${slotIdx + 1} · Desequipar`
                                  : canEquip
                                    ? 'Equipar'
                                    : '4/4 Espaços cheios'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleBuySkill(skillId)}
                                disabled={!canBuy}
                                className={`w-full min-h-[34px] px-2.5 rounded-md text-xs font-semibold font-mono-num whitespace-nowrap transition-colors ${
                                  canBuy
                                    ? `${vis.btnClass} cursor-pointer`
                                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                }`}
                              >
                                {!atUpgradeLocation
                                  ? 'Vá ao Altar/Santuário'
                                  : `Comprar · ${meta.cost}`}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Filtro por Categoria */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setUpgradeCategory('todos')}
                      className={`min-h-[32px] px-2.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        upgradeCategory === 'todos'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
                      }`}
                    >
                      Todos ({UPGRADE_DEFINITIONS.length})
                    </button>
                    {UPGRADE_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setUpgradeCategory(cat.id)}
                        className={`min-h-[32px] px-2.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                          upgradeCategory === cat.id
                            ? 'bg-sky-500 text-slate-950'
                            : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  {/* Lista de Atributos Agrupados */}
                  <div className="mt-2.5 space-y-3">
                    {UPGRADE_CATEGORIES.filter(
                      (cat) =>
                        upgradeCategory === 'todos' ||
                        upgradeCategory === cat.id,
                    ).map((cat) => {
                      const items = UPGRADE_DEFINITIONS.filter(
                        (def) => def.category === cat.id,
                      );
                      return (
                        <div key={cat.id}>
                          <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            <span>{cat.label}</span>
                            <span className="font-mono-num text-slate-500">
                              {items.length} atributos
                            </span>
                          </div>
                          <div
                            className={
                              isMobile
                                ? 'grid grid-cols-2 sm:grid-cols-3 gap-2'
                                : 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2'
                            }
                          >
                            {items.map((meta) => {
                              const level = getUpgradeLevel(
                                hud.upgrades,
                                meta.kind,
                              );
                              const cost = hud.upgradeCosts[meta.kind];
                              const affordable = hud.gold >= cost;

                              return (
                                <div
                                  key={meta.kind}
                                  className={`rounded-lg bg-slate-900/90 border border-slate-800 flex flex-col justify-between ${
                                    isMobile ? 'p-2 gap-1.5' : 'p-2.5 gap-2'
                                  }`}
                                >
                                  <div>
                                    <div className="flex items-center justify-between gap-1.5">
                                      <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
                                        {getUpgradeIcon(meta.kind)}
                                        {meta.label}
                                      </span>
                                      <span className="font-mono-num text-[11px] text-slate-400 shrink-0">
                                        Nv.{level}
                                      </span>
                                    </div>
                                    <p className="mt-1 text-[11px] leading-snug text-slate-400">
                                      {meta.detail}
                                    </p>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => handleBuyUpgrade(meta.kind)}
                                    disabled={!affordable}
                                    className={`w-full py-1.5 px-2.5 rounded-md text-xs font-semibold font-mono-num whitespace-nowrap transition-colors ${
                                      isMobile ? 'min-h-[34px]' : 'min-h-[38px]'
                                    } ${
                                      affordable
                                        ? 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                    }`}
                                  >
                                    Melhorar · {cost}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {!hud.zone2Unlocked && (
                    <div className="mt-2.5 rounded-lg bg-violet-950/45 border border-violet-700/50 p-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs">
                        <Lock className="w-4 h-4 text-violet-400 shrink-0" />
                        <div>
                          <div className="font-semibold text-white">
                            Acesso à Parte 2: Ruínas
                          </div>
                          <div className="text-[11px] text-slate-300">
                            Requisito:{' '}
                            <span
                              className={
                                hud.zone1BossDefeated
                                  ? 'text-emerald-400 font-medium'
                                  : 'text-amber-300 font-medium'
                              }
                            >
                              {hud.zone1BossDefeated
                                ? 'Titã da Clareira derrotado ✓'
                                : 'Derrotar o Titã da Clareira'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleUnlockZone2}
                        disabled={
                          !hud.zone1BossDefeated ||
                          hud.gold < hud.zone2UnlockCost
                        }
                        className={`min-h-[38px] px-3.5 rounded-md text-xs font-semibold font-mono-num whitespace-nowrap transition-colors ${
                          hud.zone1BossDefeated &&
                          hud.gold >= hud.zone2UnlockCost
                            ? 'bg-violet-600 hover:bg-violet-500 text-white cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        Liberar Parte 2 · {hud.zone2UnlockCost}
                      </button>
                    </div>
                  )}

                  {hud.zone2Unlocked && !hud.zone3Unlocked && (
                    <div className="mt-2.5 rounded-lg bg-rose-950/45 border border-rose-700/50 p-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs">
                        <Lock className="w-4 h-4 text-rose-400 shrink-0" />
                        <div>
                          <div className="font-semibold text-white">
                            Acesso à Parte 3: Cidadela Abissal
                          </div>
                          <div className="text-[11px] text-slate-300">
                            Requisito:{' '}
                            <span
                              className={
                                hud.zone2BossDefeated
                                  ? 'text-emerald-400 font-medium'
                                  : 'text-amber-300 font-medium'
                              }
                            >
                              {hud.zone2BossDefeated
                                ? 'Senhor de Obsidiana derrotado ✓'
                                : 'Derrotar o Senhor de Obsidiana'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleUnlockZone3}
                        disabled={
                          !hud.zone2BossDefeated ||
                          hud.gold < hud.zone3UnlockCost
                        }
                        className={`min-h-[38px] px-3.5 rounded-md text-xs font-semibold font-mono-num whitespace-nowrap transition-colors ${
                          hud.zone2BossDefeated &&
                          hud.gold >= hud.zone3UnlockCost
                            ? 'bg-rose-600 hover:bg-rose-500 text-white cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        Liberar Parte 3 · {hud.zone3UnlockCost}
                      </button>
                    </div>
                  )}

                  {hud.zone3Unlocked && !hud.zone4Unlocked && (
                    <div className="mt-2.5 rounded-lg bg-sky-950/45 border border-sky-700/50 p-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs">
                        <Lock className="w-4 h-4 text-sky-400 shrink-0" />
                        <div>
                          <div className="font-semibold text-white">
                            Acesso à Parte 4: Cidade Humana
                          </div>
                          <div className="text-[11px] text-slate-300">
                            Requisito:{' '}
                            <span
                              className={
                                hud.zone3BossDefeated
                                  ? 'text-emerald-400 font-medium'
                                  : 'text-amber-300 font-medium'
                              }
                            >
                              {hud.zone3BossDefeated
                                ? 'Monarca Abissal derrotado ✓'
                                : 'Derrotar o Monarca Abissal'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleUnlockZone4}
                        disabled={
                          !hud.zone3BossDefeated ||
                          hud.gold < hud.zone4UnlockCost
                        }
                        className={`min-h-[38px] px-3.5 rounded-md text-xs font-semibold font-mono-num whitespace-nowrap transition-colors ${
                          hud.zone3BossDefeated &&
                          hud.gold >= hud.zone4UnlockCost
                            ? 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        Liberar Parte 4 · {hud.zone4UnlockCost}
                      </button>
                    </div>
                  )}
                </>
              )}

              {/* Conteúdo da Aba: Habilidades */}
              {drawerTab === 'habilidades' && (
                <div className="mt-3 space-y-2.5">
                  <div
                    className={`rounded-xl bg-slate-900/90 border border-slate-800 p-3.5 flex justify-between gap-3 ${
                      isMobile
                        ? 'flex-row items-center'
                        : 'flex-col sm:flex-row sm:items-center'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-lg bg-amber-500/15 border border-amber-500/40 flex items-center justify-center shrink-0">
                        <RotateCcw className="w-5 h-5 text-amber-400" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 text-sm font-bold text-white">
                          <span>Retorno</span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span className="text-xs font-normal text-amber-300">
                            Habilidade Única
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                          Teleporta imediatamente para{' '}
                          <strong className="text-sky-300">
                            {hud.returnPoint === 'cidade'
                              ? 'o Santuário da Cidade Humana (Parte 4)'
                              : 'o Altar da Clareira (Parte 1)'}
                          </strong>{' '}
                          para vender seus drops e recuperar suas forças.
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400 font-mono-num">
                          Ponto de Retorno:{' '}
                          {hud.returnPoint === 'cidade'
                            ? 'Cidade Humana'
                            : 'Clareira'}{' '}
                          · Recarga: {hud.returnMaxCooldown}s · Atalho: tecla R
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleUseReturn}
                      disabled={!returnReady}
                      className={`min-h-[44px] px-5 rounded-lg text-xs font-semibold font-mono-num whitespace-nowrap shrink-0 transition-colors ${
                        returnReady
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {returnReady
                        ? 'Usar Retorno (R)'
                        : `Recarregando ${hud.returnCooldown.toFixed(1)}s`}
                    </button>
                  </div>

                  {hud.character === 'biel' && (
                    <div className="rounded-xl bg-slate-900/90 border border-violet-500/40 p-3.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-bold text-white">
                          <BookOpen className="w-4 h-4 text-violet-400 shrink-0" />
                          <span>{BIEL_PASSIVE_META.name}</span>
                        </div>
                        <span className="text-[11px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 rounded">
                          {BIEL_PASSIVE_META.badge}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {BIEL_PASSIVE_META.summary}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px]">
                        {BIEL_PASSIVE_META.annotations.map((ann) => (
                          <div
                            key={ann.key}
                            className="rounded-lg bg-slate-950/85 border border-slate-800 px-2.5 py-1.5"
                          >
                            <div
                              className="font-bold"
                              style={{ color: ann.accentColor }}
                            >
                              {ann.name} · {ann.aspect}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {ann.source} (6s)
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                        {BIEL_PASSIVE_META.correlations.map((cor) => (
                          <div
                            key={cor.id}
                            className="rounded-lg bg-slate-950/85 border border-slate-800 px-2.5 py-1.5"
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span
                                className="font-bold"
                                style={{ color: cor.accentColor }}
                              >
                                {cor.name}
                              </span>
                              <span className="text-[10px] text-slate-400">
                                {cor.combo}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[10px] text-slate-300 leading-snug">
                              {cor.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {hud.character === 'francis' && (
                    <div className="rounded-xl bg-slate-900/90 border border-amber-500/45 p-3.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-bold text-white">
                          <Mountain className="w-4 h-4 text-amber-400 shrink-0" />
                          <span>{FRANCIS_PASSIVE_META.name}</span>
                        </div>
                        <span className="text-[11px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 rounded">
                          {FRANCIS_PASSIVE_META.badge}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {FRANCIS_PASSIVE_META.summary}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                        {FRANCIS_PASSIVE_META.effects.map((eff) => (
                          <div
                            key={eff.key}
                            className="rounded-lg bg-slate-950/85 border border-slate-800 px-2.5 py-1.5"
                          >
                            <div
                              className="font-bold"
                              style={{ color: eff.accentColor }}
                            >
                              {eff.title}
                            </div>
                            <p className="mt-0.5 text-[10px] text-slate-300 leading-snug">
                              {eff.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {hud.character === 'martins' && (
                    <div className="rounded-xl bg-slate-900/90 border border-amber-500/45 p-3.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-bold text-white">
                          <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                          <span>{MARTINS_PASSIVE_META.name}</span>
                        </div>
                        <span className="text-[11px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 rounded">
                          {MARTINS_PASSIVE_META.badge}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {MARTINS_PASSIVE_META.summary}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                        {MARTINS_PASSIVE_META.effects.map((eff) => (
                          <div
                            key={eff.key}
                            className="rounded-lg bg-slate-950/85 border border-slate-800 px-2.5 py-1.5"
                          >
                            <div
                              className="font-bold"
                              style={{ color: eff.accentColor }}
                            >
                              {eff.title}
                            </div>
                            <p className="mt-0.5 text-[10px] text-slate-300 leading-snug">
                              {eff.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {hud.character === 'taiga' && (
                    <div className="rounded-xl bg-slate-900/90 border border-orange-500/45 p-3.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-bold text-white">
                          <Flame className="w-4 h-4 text-orange-400 shrink-0" />
                          <span>{TAIGA_PASSIVE_META.name}</span>
                        </div>
                        <span className="text-[11px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 rounded">
                          {TAIGA_PASSIVE_META.badge}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {TAIGA_PASSIVE_META.summary}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                        {TAIGA_PASSIVE_META.effects.map((eff) => (
                          <div
                            key={eff.key}
                            className="rounded-lg bg-slate-950/85 border border-slate-800 px-2.5 py-1.5"
                          >
                            <div
                              className="font-bold"
                              style={{ color: eff.accentColor }}
                            >
                              {eff.title}
                            </div>
                            <p className="mt-0.5 text-[10px] text-slate-300 leading-snug">
                              {eff.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-white">
                        Espaços Equipados ({equippedSkills.length}/
                        {MAX_EQUIPPED_SKILLS})
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Compre novas habilidades no Altar ou Santuário (aba
                        Melhorias).
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {[0, 1, 2, 3].map((slotIdx) => {
                        const skillId = equippedSkills[slotIdx];
                        if (!skillId) {
                          return (
                            <div
                              key={`slot-${slotIdx}`}
                              className="rounded-xl bg-slate-900/50 border border-dashed border-slate-800 p-3 flex items-center justify-between gap-2 text-xs text-slate-500"
                            >
                              <div>
                                <div className="font-semibold text-slate-400">
                                  Espaço {slotIdx + 1} · Vazio
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {unlockedSkills.length > equippedSkills.length
                                    ? 'Equipe uma habilidade desbloqueada abaixo.'
                                    : 'Compre no Altar ou Santuário para equipar.'}
                                </div>
                              </div>
                              <span className="font-mono-num text-[11px] text-slate-600">
                                Tecla {slotIdx + 1}
                              </span>
                            </div>
                          );
                        }

                        const meta = getEffectiveHeroSkillMeta(
                          hud.character,
                          skillId,
                          Boolean(hud.francisColossus?.active),
                          Boolean(hud.taigaTigerForm),
                        );
                        const cd = hud.bielSkillCooldowns?.[skillId] ?? 0;
                        const maxCd =
                          hud.bielSkillMaxCooldowns?.[skillId] ??
                          meta.cooldown;
                        const recast = getBielRecastInfo(
                          skillId,
                          hud.character,
                          hud.bielSkillRecast,
                        );
                        const ready = cd <= 0 || recast.active;
                        const vis = getBielSkillVisual(
                          skillId,
                          hud.character,
                          Boolean(hud.taigaTigerForm),
                        );
                        return (
                          <div
                            key={skillId}
                            className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 flex flex-col justify-between gap-2.5"
                          >
                            <div className="flex items-start gap-2.5">
                              <div
                                className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${vis.boxClass}`}
                              >
                                {vis.icon}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2 text-xs font-bold text-white">
                                  <span>{meta.name}</span>
                                  <span
                                    className={`font-mono-num text-[11px] ${vis.hotkeyClass}`}
                                  >
                                    Tecla {slotIdx + 1}
                                  </span>
                                </div>
                                <p className="mt-1 text-[11px] text-slate-300 leading-snug">
                                  {meta.description}
                                </p>
                                <p className="mt-1 text-[11px] text-slate-400 font-mono-num">
                                  Recarga: {maxCd}s
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleUseBielSkill(skillId, isMobile)
                                }
                                disabled={!ready}
                                className={`flex-1 min-h-[38px] px-3 rounded-lg text-xs font-semibold font-mono-num whitespace-nowrap transition-colors ${
                                  ready
                                    ? `${vis.btnClass} cursor-pointer`
                                    : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                                }`}
                              >
                                {recast.active && recast.label
                                  ? recast.label
                                  : ready
                                    ? `Conjurar (${slotIdx + 1})`
                                    : `Recarregando ${cd.toFixed(1)}s`}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleEquipSkill(skillId)
                                }
                                className="min-h-[38px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
                              >
                                Desequipar
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {BIEL_SKILL_ORDER.some(
                      (id) => !equippedSkills.includes(id),
                    ) && (
                      <div className="pt-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                          Outras Habilidades
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {BIEL_SKILL_ORDER.filter(
                            (id) => !equippedSkills.includes(id),
                          ).map((skillId) => {
                            const meta = getEffectiveHeroSkillMeta(
                              hud.character,
                              skillId,
                              Boolean(hud.francisColossus?.active),
                              Boolean(hud.taigaTigerForm),
                            );
                            const vis = getBielSkillVisual(
                              skillId,
                              hud.character,
                              Boolean(hud.taigaTigerForm),
                            );
                            const isUnlocked =
                              unlockedSkills.includes(skillId);
                            const canEquip =
                              isUnlocked &&
                              equippedSkills.length < MAX_EQUIPPED_SKILLS;
                            const canBuy =
                              !isUnlocked &&
                              atUpgradeLocation &&
                              hud.gold >= meta.cost;

                            return (
                              <div
                                key={skillId}
                                className="rounded-lg bg-slate-900/70 border border-slate-800 p-2.5 flex items-center justify-between gap-2.5"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <div
                                    className={`w-8 h-8 rounded-md border flex items-center justify-center shrink-0 ${vis.boxClass}`}
                                  >
                                    {vis.icon}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold text-white truncate">
                                      {meta.name}
                                    </div>
                                    <div className="text-[11px] text-slate-400 font-mono-num">
                                      {isUnlocked
                                        ? `Recarga: ${meta.cooldown}s`
                                        : `Bloqueada · ${meta.cost} ouro`}
                                    </div>
                                  </div>
                                </div>

                                {isUnlocked ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleEquipSkill(skillId)
                                    }
                                    disabled={!canEquip}
                                    className={`min-h-[34px] px-3 rounded-md text-xs font-semibold shrink-0 transition-colors ${
                                      canEquip
                                        ? 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                    }`}
                                  >
                                    {canEquip ? 'Equipar' : '4/4 Cheio'}
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleBuySkill(skillId)}
                                    disabled={!canBuy}
                                    className={`min-h-[34px] px-3 rounded-md text-xs font-semibold font-mono-num shrink-0 transition-colors ${
                                      canBuy
                                        ? `${vis.btnClass} cursor-pointer`
                                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                    }`}
                                  >
                                    {atUpgradeLocation
                                      ? `Comprar · ${meta.cost}`
                                      : 'Altar/Santuário'}
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
              </div>
            </div>
          )}

          {/* Controles no Celular */}
          {isMobile && drawerTab === null && dialogueNpcId === null && (
            <MobileControls
              onMoveChange={(x, z) => controllerRef.current?.setVirtualMove(x, z)}
              onAttackHoldChange={(held) =>
                controllerRef.current?.setVirtualAttackHeld(held)
              }
              character={hud.character}
              bielSkillCooldowns={
                hud.bielSkillCooldowns ?? createInitialBielSkillCooldowns()
              }
              bielSkillRecast={hud.bielSkillRecast}
              francisColossusActive={Boolean(hud.francisColossus?.active)}
              taigaTigerForm={Boolean(hud.taigaTigerForm)}
              equippedBielSkills={equippedSkills}
              onUseBielSkill={(skill) => handleUseBielSkill(skill, true)}
              dashCooldown={hud.dashCooldown ?? 0}
              dashMaxCooldown={hud.dashMaxCooldown ?? 3.6}
              onDashPress={() => controllerRef.current?.useDash()}
              interactLabel={
                hud.activeSewer?.nearExit
                  ? 'Subir'
                  : hud.activeInterior?.nearExitDoor
                    ? 'Sair'
                    : hud.nearChest
                      ? hud.nearChest.ready
                        ? 'Abrir Baú'
                        : 'Baú...'
                      : hud.nearCityNpc
                        ? 'Conversar'
                        : hud.nearSewerEntrance
                          ? 'Esgoto'
                          : hud.nearDoor
                            ? 'Entrar'
                            : hud.nearNpc
                              ? 'Falar'
                              : hud.nearCityAltar
                                ? 'Santuário'
                                : null
              }
              onInteractPress={() => controllerRef.current?.tryContextInteract()}
              rotatedLandscape={forceCssLandscape}
            />
          )}

          {/* Barra de Habilidades do Herói + Esquiva + Dock Inferior Colapsável no PC */}
          {!isMobile && (
            <div className="pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 w-[min(900px,94vw)]">
              <div className="pointer-events-auto flex items-center gap-2 rounded-xl bg-slate-950/90 border border-slate-800 px-2.5 py-1.5 shadow-xl flex-wrap justify-center">
                {[0, 1, 2, 3].map((slotIdx) => {
                  const skillId = equippedSkills[slotIdx];
                  if (!skillId) {
                    return (
                      <button
                        key={`empty-slot-${slotIdx}`}
                        type="button"
                        onClick={() =>
                          setDrawerTab(
                            unlockedSkills.length > 0
                              ? 'habilidades'
                              : 'melhorias',
                          )
                        }
                        className="min-h-[38px] px-3 rounded-lg border border-dashed border-slate-800 bg-slate-950/60 hover:bg-slate-900 text-xs font-medium text-slate-500 hover:text-slate-300 flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                      >
                        <span className="font-mono-num text-[11px] font-bold">
                          {slotIdx + 1}
                        </span>
                        <span>Vazio</span>
                      </button>
                    );
                  }

                  const meta = getEffectiveHeroSkillMeta(
                    hud.character,
                    skillId,
                    Boolean(hud.francisColossus?.active),
                    Boolean(hud.taigaTigerForm),
                  );
                  const cd = hud.bielSkillCooldowns?.[skillId] ?? 0;
                  const recast = getBielRecastInfo(
                    skillId,
                    hud.character,
                    hud.bielSkillRecast,
                  );
                  const ready = cd <= 0 || recast.active;
                  const vis = getBielSkillVisual(
                    skillId,
                    hud.character,
                    Boolean(hud.taigaTigerForm),
                  );
                  return (
                    <button
                      key={skillId}
                      type="button"
                      onClick={() => handleUseBielSkill(skillId, false)}
                      className={`min-h-[38px] px-3 rounded-lg border flex items-center gap-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                        recast.active
                          ? 'bg-slate-900/95 hover:bg-slate-800 border-amber-400/75 text-white cursor-pointer ring-1 ring-amber-400/40'
                          : ready
                            ? 'bg-slate-900/95 hover:bg-slate-800 border-slate-700 text-white cursor-pointer'
                            : 'bg-slate-950/80 border-slate-800/80 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <span
                        className={`font-mono-num text-[11px] font-bold ${vis.hotkeyClass}`}
                      >
                        {slotIdx + 1}
                      </span>
                      {vis.icon}
                      <span>{meta.name}</span>
                      {recast.active && recast.label ? (
                        <span className="font-mono-num text-[10px] font-bold text-amber-300">
                          {recast.label}
                        </span>
                      ) : (
                        !ready && (
                          <span className="font-mono-num text-[11px] text-amber-300">
                            {cd.toFixed(1)}s
                          </span>
                        )
                      )}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => controllerRef.current?.useDash()}
                  className={`min-h-[38px] px-3 rounded-lg border flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    (hud.dashCooldown ?? 0) <= 0
                      ? 'bg-emerald-950/85 hover:bg-emerald-900 border-emerald-500/50 text-emerald-200 cursor-pointer'
                      : 'bg-slate-950/80 border-slate-800/80 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <span className="font-mono-num text-[10px] font-bold text-emerald-300">
                    Shift
                  </span>
                  <Wind className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span>Esquivar</span>
                  {(hud.dashCooldown ?? 0) > 0 && (
                    <span className="font-mono-num text-[11px] text-amber-300">
                      {(hud.dashCooldown ?? 0).toFixed(1)}s
                    </span>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setDockCollapsed((v) => !v)}
                className="pointer-events-auto flex items-center gap-1.5 rounded-md bg-slate-950/90 border border-slate-800 px-3 py-1 text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer transition-colors"
              >
                {dockCollapsed ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    Mostrar painel
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    Ocultar painel
                  </>
                )}
              </button>

              {!dockCollapsed && (
                <div className="pointer-events-auto w-full rounded-xl bg-slate-950/90 border border-slate-800 px-4 py-2.5 flex items-center justify-between gap-3 shadow-xl">
                  <div className="text-xs text-slate-300 flex items-center gap-2 flex-wrap">
                    <span>WASD Mover</span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span>Clique/Espaço Atacar</span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span>Shift Esquivar</span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span>1-4 Habilidades</span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span>E Interagir</span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span>R Retorno</span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setDrawerTab((v) =>
                          v === 'melhorias' ? null : 'melhorias',
                        )
                      }
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        drawerTab === 'melhorias'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-100'
                      }`}
                    >
                      Melhorias
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setDrawerTab((v) =>
                          v === 'habilidades' ? null : 'habilidades',
                        )
                      }
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        drawerTab === 'habilidades'
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-100'
                      }`}
                    >
                      Habilidades
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
