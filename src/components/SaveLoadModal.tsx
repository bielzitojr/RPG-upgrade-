import { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Cloud,
  Download,
  HardDrive,
  LogIn,
  LogOut,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { signInWithGoogle, signOutFirebase } from '../firebase';
import { CHARACTERS } from '../game/characters';
import {
  SAVE_SLOTS,
  loadAllSaves,
  removeSaveSlot,
  saveToSlot,
} from '../game/saveStorage';
import {
  GameSavePayload,
  SaveSlotId,
  SavedGameSlot,
} from '../game/types';
import { getZoneLabel } from '../game/forestZones';
import { sumUpgradeLevels } from '../game/upgrades';

interface SaveLoadModalProps {
  open: boolean;
  mode: 'menu' | 'ingame';
  isMobile: boolean;
  user: User | null;
  onClose: () => void;
  onGetSnapshot?: (
    slotId: SaveSlotId,
    slotName: string,
  ) => GameSavePayload | null;
  onLoadSave: (save: SavedGameSlot) => void;
  onNotify: (msg: string, tone?: 'info' | 'gold' | 'unlock' | 'warn') => void;
}

function formatDatePtBr(ms: number): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

export function SaveLoadModal({
  open,
  mode,
  isMobile,
  user,
  onClose,
  onGetSnapshot,
  onLoadSave,
  onNotify,
}: SaveLoadModalProps) {
  const [cloudSaves, setCloudSaves] = useState<SavedGameSlot[]>([]);
  const [localSaves, setLocalSaves] = useState<SavedGameSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [busySlot, setBusySlot] = useState<SaveSlotId | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const refreshSaves = useCallback(async () => {
    setLoading(true);
    try {
      const { cloud, local } = await loadAllSaves(user?.uid ?? null);
      setCloudSaves(cloud);
      setLocalSaves(local);
    } catch {
      onNotify('Não foi possível sincronizar os saves da nuvem.', 'warn');
    } finally {
      setLoading(false);
    }
  }, [user, onNotify]);

  useEffect(() => {
    if (open) {
      void refreshSaves();
    }
  }, [open, refreshSaves]);

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    try {
      await signInWithGoogle();
      onNotify('Conectado à nuvem com Google!', 'gold');
    } catch {
      onNotify('Login cancelado ou bloqueado pelo navegador.', 'warn');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOutFirebase();
      setCloudSaves([]);
      onNotify('Conta desconectada. Saves locais continuam disponíveis.', 'info');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveSlot = async (slotId: SaveSlotId, label: string) => {
    if (!onGetSnapshot) return;
    const snapshot = onGetSnapshot(slotId, label);
    if (!snapshot) return;

    setBusySlot(slotId);
    try {
      const res = await saveToSlot(user?.uid ?? null, snapshot);
      await refreshSaves();
      onNotify(
        res.savedCloud
          ? `Progresso salvo em "${label}" na nuvem e localmente!`
          : `Progresso salvo localmente em "${label}"!`,
        'gold',
      );
    } catch {
      onNotify('Erro ao salvar na nuvem; salvo apenas localmente.', 'warn');
      await refreshSaves();
    } finally {
      setBusySlot(null);
    }
  };

  const handleDeleteSlot = async (save: SavedGameSlot) => {
    setBusySlot(save.slotId);
    try {
      await removeSaveSlot(user?.uid ?? null, save.slotId, 'both');
      await refreshSaves();
      onNotify('Save removido.', 'info');
    } catch {
      onNotify('Erro ao remover save da nuvem.', 'warn');
    } finally {
      setBusySlot(null);
    }
  };

  const findSlotEntry = (slotId: SaveSlotId): SavedGameSlot | null => {
    const cloud = cloudSaves.find((s) => s.slotId === slotId);
    if (cloud) return cloud;
    const local = localSaves.find((s) => s.slotId === slotId);
    return local ?? null;
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-2 sm:p-4">
      <div
        className={`w-full max-w-2xl rounded-2xl bg-slate-950 border border-slate-800 shadow-2xl max-h-full overflow-y-auto ${
          isMobile ? 'p-3' : 'p-4 sm:p-5'
        }`}
      >
        {/* Cabeçalho */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-white">
              {mode === 'ingame'
                ? 'Salvar e Carregar Jogo'
                : 'Carregar Jogo Salvo'}
            </h2>
            <p className="text-[11px] text-slate-400">
              {user
                ? 'Conectado: saves sincronizados na nuvem e no dispositivo.'
                : 'Saves armazenados localmente. Entre com Google para salvar na nuvem.'}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {user ? (
              <button
                type="button"
                onClick={() => void handleGoogleSignOut()}
                disabled={authBusy}
                className="min-h-[38px] px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer"
                title={user.email ?? 'Conectado'}
              >
                <Cloud className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="max-w-[110px] truncate">
                  {user.displayName || 'Conta Google'}
                </span>
                <LogOut className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleGoogleSignIn()}
                disabled={authBusy}
                className="min-h-[38px] px-3 rounded-lg bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-xs font-medium text-sky-200 flex items-center gap-1.5 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span>{authBusy ? 'Conectando...' : 'Nuvem (Google)'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="min-h-[38px] min-w-[38px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center justify-center gap-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span className="hidden sm:inline">Fechar</span>
            </button>
          </div>
        </div>

        {/* Lista de Slots */}
        <div
          className={`mt-3 grid gap-2 ${
            isMobile ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'
          }`}
        >
          {SAVE_SLOTS.map(({ id, label }) => {
            const entry = findSlotEntry(id);
            const isAuto = id === 'autosave';
            const isBusy = busySlot === id;
            const charProfile = entry ? CHARACTERS[entry.character] : null;
            const totalUpgrades = entry
              ? sumUpgradeLevels(entry.upgrades)
              : 0;

            return (
              <div
                key={id}
                className="rounded-xl bg-slate-900/90 border border-slate-800 p-2.5 sm:p-3 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-semibold text-white">
                      {label}
                    </span>
                    {entry && (
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-medium ${
                          entry.source === 'cloud'
                            ? 'text-emerald-300'
                            : 'text-slate-400'
                        }`}
                      >
                        {entry.source === 'cloud' ? (
                          <Cloud className="w-3 h-3" />
                        ) : (
                          <HardDrive className="w-3 h-3" />
                        )}
                        {entry.source === 'cloud' ? 'Nuvem' : 'Local'}
                      </span>
                    )}
                  </div>

                  {loading && !entry ? (
                    <div className="mt-2 text-[11px] text-slate-500">
                      Verificando...
                    </div>
                  ) : entry && charProfile ? (
                    <div className="mt-1.5 space-y-0.5 text-[11px] text-slate-300">
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="font-display font-bold"
                          style={{ color: charProfile.accentHex }}
                        >
                          {charProfile.name}
                        </span>
                        <span className="text-slate-400">
                          {getZoneLabel(entry.zone)}
                        </span>
                      </div>
                      <div className="font-mono-num text-slate-300">
                        Ouro: {entry.gold} · Melhorias: {totalUpgrades} ·
                        Abates: {entry.totalKills}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Salvo em {formatDatePtBr(entry.updatedAtMs)}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2 text-[11px] text-slate-500">
                      Espaço vazio
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 pt-1">
                  {mode === 'ingame' && !isAuto && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleSaveSlot(id, label)}
                      className="flex-1 min-h-[38px] px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5 shrink-0" />
                      <span>{isBusy ? 'Salvando...' : 'Salvar'}</span>
                    </button>
                  )}

                  {entry && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onLoadSave(entry)}
                      className="flex-1 min-h-[38px] px-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>Carregar</span>
                    </button>
                  )}

                  {entry && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDeleteSlot(entry)}
                      aria-label={`Excluir ${label}`}
                      className="min-h-[38px] min-w-[38px] px-2 rounded-lg bg-slate-800 hover:bg-rose-900/70 text-slate-300 hover:text-rose-200 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
