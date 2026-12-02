import { Grid, Layers, Lock, Palette, Sliders, Sparkles, X } from 'lucide-react';
import { ProPixelizerSettings } from '../game/proPixelizer';

interface SettingsModalProps {
  open: boolean;
  isMobile: boolean;
  proPixelizer: ProPixelizerSettings;
  onClose: () => void;
}

const FANTASIA_32_SWATCHES = [
  '#181425',
  '#3b5dc9',
  '#63c74d',
  '#feae34',
  '#e43b44',
];

export function SettingsModal({
  open,
  isMobile,
  proPixelizer,
  onClose,
}: SettingsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-950/80 p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div
        className={`w-full max-w-lg rounded-2xl bg-slate-950 border border-slate-800 shadow-2xl my-auto max-h-full overflow-y-auto ${
          isMobile ? 'p-3.5' : 'p-5'
        }`}
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-sky-400 shrink-0" />
            <h2
              id="settings-modal-title"
              className="font-display text-base sm:text-lg font-bold text-white"
            >
              Configurações
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {/* Filtro ProPixelizer Fixo como Padrão */}
          <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-sm font-semibold text-white">
                    Filtro ProPixelizer
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                  Estética 3D pixelada padrão do jogo (configuração fixa).
                </p>
              </div>

              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-950/90 border border-sky-500/45 text-sky-300 shrink-0">
                <Lock className="w-3.5 h-3.5" />
                Ativado
              </span>
            </div>

            <div className="mt-3.5 pt-3.5 border-t border-slate-800/90 space-y-2.5">
              {/* 1. Mapa de metadados por objeto (Object-ID) */}
              <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/75 border border-slate-800/80 px-3 py-2">
                <div className="flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <div>
                    <div className="text-xs font-medium text-slate-200">
                      Mapa de metadados por objeto (Object-ID)
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Identifica entidades, terrenos e prioridades por objeto
                    </div>
                  </div>
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded shrink-0 bg-emerald-950/80 text-emerald-300 border border-emerald-500/35">
                  Ativo
                </span>
              </div>

              {/* 2. Pixelização por blocos */}
              <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/75 border border-slate-800/80 px-3 py-2">
                <div className="flex items-center gap-2">
                  <Grid className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <div>
                    <div className="text-xs font-medium text-slate-200">
                      Pixelização por blocos (Block Snapping)
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Alinha super-pixels ao objeto em primeiro plano
                    </div>
                  </div>
                </div>
                <span className="font-mono-num text-xs font-semibold px-2.5 py-1 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 shrink-0">
                  {proPixelizer.blockSize}×{proPixelizer.blockSize} px
                </span>
              </div>

              {/* 3. Contorno */}
              <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-950/75 border border-slate-800/80 px-3 py-2">
                <div>
                  <div className="text-xs font-medium text-slate-200">
                    Contorno (Outline)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Bordas nítidas por Object-ID e profundidade
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-sky-950/90 border border-sky-500/45 text-sky-300 shrink-0">
                  Ligado
                </span>
              </div>

              {/* 4. Dithering e paleta retrô */}
              <div className="rounded-lg bg-slate-950/75 border border-slate-800/80 px-3 py-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Palette className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-xs font-medium text-slate-200">
                        Dithering e paleta retrô
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Matriz Bayer 4×4 + paleta Fantasia 32
                      </div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-950/80 border border-emerald-500/45 text-emerald-300 shrink-0">
                    Ligado
                  </span>
                </div>

                <div className="mt-2.5 rounded-lg border border-emerald-500/45 bg-slate-900 p-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-white">
                        Fantasia 32
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 leading-tight">
                        32 cores RPG de alto contraste
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {FANTASIA_32_SWATCHES.map((hex) => (
                        <span
                          key={hex}
                          className="w-3 h-3 rounded-sm border border-slate-700"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
