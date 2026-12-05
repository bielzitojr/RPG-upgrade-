import { useRef, useState } from 'react';
import {
  BookOpen,
  DoorOpen,
  Flame,
  Hammer,
  Hourglass,
  Mountain,
  Orbit,
  Shield,
  Snowflake,
  Sparkles,
  Sprout,
  Waves,
  Wind,
} from 'lucide-react';
import { getEffectiveHeroSkillMeta } from '../game/bielSkills';
import {
  BielSkillCooldowns,
  BielSkillId,
  BielSkillRecastState,
  CharacterId,
} from '../game/types';

interface MobileControlsProps {
  onMoveChange: (x: number, z: number) => void;
  onAttackHoldChange: (held: boolean) => void;
  character?: CharacterId;
  bielSkillCooldowns?: BielSkillCooldowns;
  bielSkillRecast?: BielSkillRecastState;
  francisColossusActive?: boolean;
  taigaTigerForm?: boolean;
  equippedBielSkills?: BielSkillId[];
  onUseBielSkill?: (skill: BielSkillId) => void;
  dashCooldown?: number;
  dashMaxCooldown?: number;
  onDashPress?: () => void;
  interactLabel?: string | null;
  onInteractPress?: () => void;
  rotatedLandscape?: boolean;
}

function getMobileSkillStyle(
  skill: BielSkillId,
  character: CharacterId,
  francisColossusActive = false,
  taigaTigerForm = false,
) {
  if (character === 'biel') {
    switch (skill) {
      case 'bolaDeFogo':
        return {
          icon: <Sprout className="w-4 h-4 text-emerald-300" />,
          readyClass:
            'bg-emerald-950/90 active:bg-emerald-800 border-emerald-400/80 text-emerald-100',
        };
      case 'estacaDeGelo':
        return {
          icon: <Orbit className="w-4 h-4 text-sky-300" />,
          readyClass:
            'bg-sky-950/90 active:bg-sky-800 border-sky-400/80 text-sky-100',
        };
      case 'laminaDeAgua':
        return {
          icon: <Hourglass className="w-4 h-4 text-amber-300" />,
          readyClass:
            'bg-amber-950/90 active:bg-amber-800 border-amber-400/80 text-amber-100',
        };
      case 'chuvaDePedras':
        return {
          icon: <BookOpen className="w-4 h-4 text-violet-300" />,
          readyClass:
            'bg-violet-950/90 active:bg-violet-800 border-violet-400/80 text-violet-100',
        };
    }
  }
  if (character === 'francis') {
    switch (skill) {
      case 'bolaDeFogo':
        return {
          icon: <Hammer className="w-4 h-4 text-amber-300" />,
          readyClass: francisColossusActive
            ? 'bg-orange-950/90 active:bg-orange-800 border-amber-400/90 text-amber-100'
            : 'bg-amber-950/90 active:bg-amber-800 border-amber-400/80 text-amber-100',
        };
      case 'estacaDeGelo':
        return {
          icon: <Shield className="w-4 h-4 text-yellow-300" />,
          readyClass:
            'bg-stone-900/95 active:bg-stone-800 border-amber-400/80 text-amber-100',
        };
      case 'laminaDeAgua':
        return {
          icon: <Wind className="w-4 h-4 text-orange-300" />,
          readyClass:
            'bg-orange-950/90 active:bg-orange-800 border-orange-400/80 text-orange-100',
        };
      case 'chuvaDePedras':
        return {
          icon: <Mountain className="w-4 h-4 text-amber-300" />,
          readyClass:
            'bg-amber-950/90 active:bg-amber-800 border-amber-400/80 text-amber-100',
        };
    }
  }
  if (character === 'taiga') {
    switch (skill) {
      case 'bolaDeFogo':
        return {
          icon: <Flame className="w-4 h-4 text-orange-300" />,
          readyClass: taigaTigerForm
            ? 'bg-rose-950/90 active:bg-rose-800 border-orange-400/90 text-orange-100'
            : 'bg-orange-950/90 active:bg-orange-800 border-orange-400/80 text-orange-100',
        };
      case 'estacaDeGelo':
        return {
          icon: taigaTigerForm ? (
            <Sparkles className="w-4 h-4 text-amber-300" />
          ) : (
            <Shield className="w-4 h-4 text-yellow-300" />
          ),
          readyClass: taigaTigerForm
            ? 'bg-amber-950/90 active:bg-amber-800 border-red-400/80 text-amber-100'
            : 'bg-yellow-950/90 active:bg-yellow-800 border-yellow-400/80 text-yellow-100',
        };
      case 'laminaDeAgua':
        return {
          icon: <Wind className="w-4 h-4 text-amber-300" />,
          readyClass:
            'bg-amber-950/90 active:bg-amber-800 border-orange-400/80 text-amber-100',
        };
      case 'chuvaDePedras':
        return {
          icon: <Sparkles className="w-4 h-4 text-yellow-300" />,
          readyClass: taigaTigerForm
            ? 'bg-red-950/90 active:bg-red-800 border-amber-400/90 text-amber-100'
            : 'bg-amber-950/90 active:bg-amber-800 border-yellow-400/80 text-amber-100',
        };
    }
  }
  switch (skill) {
    case 'bolaDeFogo':
      return {
        icon: <Flame className="w-4 h-4 text-orange-300" />,
        readyClass:
          'bg-orange-950/90 active:bg-orange-800 border-orange-400/80 text-orange-100',
      };
    case 'estacaDeGelo':
      return {
        icon: <Snowflake className="w-4 h-4 text-sky-300" />,
        readyClass:
          'bg-sky-950/90 active:bg-sky-800 border-sky-400/80 text-sky-100',
      };
    case 'laminaDeAgua':
      return {
        icon: <Waves className="w-4 h-4 text-teal-300" />,
        readyClass:
          'bg-teal-950/90 active:bg-teal-800 border-teal-400/80 text-teal-100',
      };
    case 'chuvaDePedras':
      return {
        icon: <Mountain className="w-4 h-4 text-amber-300" />,
        readyClass:
          'bg-amber-950/90 active:bg-amber-800 border-amber-400/80 text-amber-100',
      };
  }
}

function getMobileRecastLabel(
  skill: BielSkillId,
  character: CharacterId,
  recast?: BielSkillRecastState,
): string | null {
  if (!recast) return null;
  if (character === 'francis') {
    if (skill === 'chuvaDePedras' && recast.francisColossusActive) {
      return recast.francisColossusRemaining !== undefined
        ? `Recolher ${recast.francisColossusRemaining.toFixed(0)}s`
        : 'Recolher';
    }
    return null;
  }
  if (character === 'taiga') {
    if (!recast.taigaTigerForm) {
      if (skill === 'bolaDeFogo' && recast.taigaQRecastActive) return 'Reativar';
      if (skill === 'estacaDeGelo' && recast.taigaGuardActive) return 'Detonar';
    }
    return null;
  }
  if (character !== 'biel') return null;
  if (skill === 'bolaDeFogo' && recast.seedActive) return 'Reativar';
  if (skill === 'estacaDeGelo' && recast.portalAwaitingB) return 'Portal B';
  if (skill === 'laminaDeAgua' && recast.temporalActive) {
    return recast.temporalRemaining !== undefined
      ? `Voltar ${recast.temporalRemaining.toFixed(0)}s`
      : 'Voltar';
  }
  return null;
}

export function MobileControls({
  onMoveChange,
  onAttackHoldChange,
  character = 'biel',
  bielSkillCooldowns,
  bielSkillRecast,
  francisColossusActive = false,
  taigaTigerForm = false,
  equippedBielSkills = [],
  onUseBielSkill,
  dashCooldown = 0,
  onDashPress,
  interactLabel,
  onInteractPress,
  rotatedLandscape = false,
}: MobileControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const activePointerRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxRadius = 38;

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = rotatedLandscape ? clientY - cy : clientX - cx;
    let dy = rotatedLandscape ? -(clientX - cx) : clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    onMoveChange(dx / maxRadius, dy / maxRadius);
  };

  const resetStick = () => {
    activePointerRef.current = null;
    setKnob({ x: 0, y: 0 });
    onMoveChange(0, 0);
  };

  return (
    <>
      {/* Joystick Virtual (Polegar Esquerdo) */}
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          activePointerRef.current = e.pointerId;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointerRef.current !== e.pointerId) return;
          e.stopPropagation();
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (activePointerRef.current !== e.pointerId) return;
          e.stopPropagation();
          resetStick();
        }}
        onPointerCancel={resetStick}
        style={{ touchAction: 'none' }}
        className="fixed bottom-5 left-5 z-20 w-28 h-28 rounded-full bg-slate-950/75 border-2 border-slate-600/70 flex items-center justify-center select-none"
      >
        <div
          className="w-12 h-12 rounded-full bg-sky-500/85 border border-sky-200 shadow-lg pointer-events-none"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        />
      </div>

      {/* Botões de Ação e Habilidades (Polegar Direito) */}
      <div
        style={{ touchAction: 'none' }}
        className="fixed bottom-5 right-5 z-20 flex flex-col items-end gap-2.5 select-none"
      >
        {interactLabel && onInteractPress && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onInteractPress();
            }}
            className="min-h-[42px] px-3.5 rounded-xl bg-amber-500/95 active:bg-amber-400 border border-amber-200 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-xl"
          >
            <DoorOpen className="w-4 h-4 shrink-0" />
            <span>{interactLabel}</span>
          </button>
        )}

        {bielSkillCooldowns && onUseBielSkill && equippedBielSkills.length > 0 && (
          <div className="grid grid-cols-2 gap-2">
            {equippedBielSkills.slice(0, 4).map((skillId, slotIdx) => {
              const colActive =
                francisColossusActive ||
                (character === 'francis' &&
                  Boolean(bielSkillRecast?.francisColossusActive));
              const tigerActive =
                taigaTigerForm ||
                (character === 'taiga' && Boolean(bielSkillRecast?.taigaTigerForm));
              const meta = getEffectiveHeroSkillMeta(
                character,
                skillId,
                colActive,
                tigerActive,
              );
              const cd = bielSkillCooldowns[skillId] ?? 0;
              const recastLabel = getMobileRecastLabel(
                skillId,
                character,
                bielSkillRecast,
              );
              const ready = cd <= 0 || recastLabel !== null;
              const style = getMobileSkillStyle(
                skillId,
                character,
                colActive,
                tigerActive,
              );
              return (
                <button
                  key={skillId}
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onUseBielSkill(skillId);
                  }}
                  className={`relative w-13 h-13 rounded-xl border flex flex-col items-center justify-center gap-0.5 shadow-lg transition-colors ${
                    recastLabel
                      ? `${style.readyClass} ring-2 ring-amber-300/80`
                      : ready
                        ? style.readyClass
                        : 'bg-slate-950/90 border-slate-700 text-slate-400'
                  }`}
                >
                  <span className="absolute top-0.5 left-1 font-mono-num text-[9px] opacity-75">
                    {slotIdx + 1}
                  </span>
                  {ready ? (
                    <>
                      {style.icon}
                      <span className="text-[10px] font-semibold leading-none truncate max-w-[48px]">
                        {recastLabel ?? meta.shortName}
                      </span>
                    </>
                  ) : (
                    <span className="font-mono-num text-xs font-bold text-slate-300">
                      {cd.toFixed(1)}s
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-end gap-2.5">
          {onDashPress && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onDashPress();
              }}
              className={`w-14 h-14 rounded-full border-2 flex flex-col items-center justify-center gap-0.5 shadow-lg transition-colors ${
                dashCooldown <= 0
                  ? 'bg-emerald-700/90 active:bg-emerald-500 border-emerald-300 text-white'
                  : 'bg-slate-950/90 border-slate-700 text-slate-400'
              }`}
            >
              {dashCooldown <= 0 ? (
                <>
                  <Wind className="w-4 h-4" />
                  <span className="text-[9px] font-bold leading-none">Esquiva</span>
                </>
              ) : (
                <span className="font-mono-num text-[11px] font-bold text-slate-300">
                  {dashCooldown.toFixed(1)}s
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              onAttackHoldChange(true);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              onAttackHoldChange(false);
            }}
            onPointerCancel={() => onAttackHoldChange(false)}
            className="w-20 h-20 rounded-full bg-sky-600/90 active:bg-sky-500 border-2 border-sky-300 text-white flex flex-col items-center justify-center gap-1 shadow-xl"
          >
            <Sparkles className="w-6 h-6" />
            <span className="text-[11px] font-bold">Atacar</span>
          </button>
        </div>
      </div>
    </>
  );
}
