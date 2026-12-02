import {
  deleteCloudSave,
  listCloudSaves,
  saveGameToCloud,
} from '../firebase';
import {
  sanitizeEquippedSkills,
  sanitizeUnlockedSkills,
} from './bielSkills';
import {
  GameSavePayload,
  SaveSlotId,
  SavedGameSlot,
} from './types';
import { sanitizeUpgrades } from './upgrades';

const LOCAL_SAVES_KEY = 'cronicas_arcanas_saves_v1';

export const SAVE_SLOTS: Array<{ id: SaveSlotId; label: string }> = [
  { id: 'slot_1', label: 'Espaço 1' },
  { id: 'slot_2', label: 'Espaço 2' },
  { id: 'slot_3', label: 'Espaço 3' },
  { id: 'autosave', label: 'Salvamento Automático' },
];

export function listLocalSaves(): SavedGameSlot[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_SAVES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Record<string, SavedGameSlot>;
    if (!parsed || typeof parsed !== 'object') return [];
    return Object.values(parsed)
      .filter((s) => s && typeof s === 'object' && s.slotId && s.character)
      .map((s) => {
        const unlockedSkills = sanitizeUnlockedSkills(s.unlockedSkills);
        return {
          ...s,
          upgrades: sanitizeUpgrades(s.upgrades),
          unlockedSkills,
          equippedSkills: sanitizeEquippedSkills(s.equippedSkills, unlockedSkills),
          source: 'local' as const,
        };
      })
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch {
    return [];
  }
}

export function saveGameToLocal(save: GameSavePayload): SavedGameSlot {
  const entry: SavedGameSlot = {
    ...save,
    source: 'local',
    updatedAtMs: Date.now(),
  };
  try {
    const raw = window.localStorage.getItem(LOCAL_SAVES_KEY);
    const map: Record<string, SavedGameSlot> = raw ? JSON.parse(raw) : {};
    map[save.slotId] = entry;
    window.localStorage.setItem(LOCAL_SAVES_KEY, JSON.stringify(map));
  } catch {
    // Ignora falha de quota em modo privado
  }
  return entry;
}

export function deleteLocalSave(slotId: SaveSlotId): void {
  try {
    const raw = window.localStorage.getItem(LOCAL_SAVES_KEY);
    if (!raw) return;
    const map: Record<string, SavedGameSlot> = JSON.parse(raw);
    delete map[slotId];
    window.localStorage.setItem(LOCAL_SAVES_KEY, JSON.stringify(map));
  } catch {
    // Ignora falha de storage
  }
}

export async function loadAllSaves(uid: string | null): Promise<{
  cloud: SavedGameSlot[];
  local: SavedGameSlot[];
}> {
  const local = listLocalSaves();
  if (!uid) {
    return { cloud: [], local };
  }
  const cloud = await listCloudSaves(uid);
  return { cloud, local };
}

export async function saveToSlot(
  uid: string | null,
  save: GameSavePayload,
): Promise<{ savedCloud: boolean; savedLocal: boolean }> {
  saveGameToLocal(save);
  if (!uid) {
    return { savedCloud: false, savedLocal: true };
  }
  await saveGameToCloud(uid, save);
  return { savedCloud: true, savedLocal: true };
}

export async function removeSaveSlot(
  uid: string | null,
  slotId: SaveSlotId,
  source: 'cloud' | 'local' | 'both' = 'both',
): Promise<void> {
  if (source === 'local' || source === 'both') {
    deleteLocalSave(slotId);
  }
  if (uid && (source === 'cloud' || source === 'both')) {
    await deleteCloudSave(uid, slotId);
  }
}
