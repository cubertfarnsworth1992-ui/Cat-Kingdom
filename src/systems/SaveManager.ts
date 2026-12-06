import type { GameSave } from '../types/GameTypes';
import { DEFAULT_SELECTED_TOPICS } from '../data/topics';

export const SAVE_KEY = 'cat-kingdom-save';
export const SAVE_VERSION = 3;

export function createDefaultSave(): GameSave {
  return {
    schemaVersion: SAVE_VERSION,
    catName: 'Miezbert',
    gold: 8,
    level: 1,
    streak: 0,
    totalCorrect: 0,
    totalAttempted: 0,
    selectedTopics: [...DEFAULT_SELECTED_TOPICS],
    stats: { health: 10, strength: 1, stamina: 5, attackSpeed: 1, movementSpeed: 1 },
    bowl: { lastFedDate: null },
    unlockedAbilities: [],
    unlockedAnimations: ['idle', 'happy', 'eating', 'sleeping', 'walking', 'attacking', 'hurt'],
    decorations: ['woven-rug'],
    placedDecorations: {},
    caughtMice: 0,
    inventory: {}
  };
}

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function hasValidBaseFields(value: UnknownRecord): boolean {
  if (typeof value.catName !== 'string' || typeof value.gold !== 'number' || typeof value.level !== 'number') return false;
  if (!Array.isArray(value.selectedTopics) || !isRecord(value.stats) || !isRecord(value.bowl)) return false;
  const stats = value.stats;
  const bowl = value.bowl;
  const statKeys = ['health', 'strength', 'stamina', 'attackSpeed', 'movementSpeed'];
  const numericKeys = ['gold', 'level', 'streak', 'totalCorrect', 'totalAttempted', 'caughtMice'];
  return numericKeys.every((key) => typeof value[key] === 'number' && Number.isFinite(value[key])) &&
    statKeys.every((key) => typeof stats[key] === 'number' && Number.isFinite(stats[key])) &&
    (bowl.lastFedDate === null || typeof bowl.lastFedDate === 'string') &&
    isStringArray(value.selectedTopics) && isStringArray(value.unlockedAbilities) &&
    isStringArray(value.unlockedAnimations) && isStringArray(value.decorations);
}

function isValidVersionOneSave(value: unknown): value is UnknownRecord {
  return isRecord(value) && value.schemaVersion === 1 && hasValidBaseFields(value);
}

function isValidInventory(value: unknown): value is Record<string, number> {
  return isRecord(value) && Object.values(value).every((count) =>
    typeof count === 'number' && Number.isInteger(count) && count >= 0
  );
}

function isValidPlacedDecorations(value: unknown): value is GameSave['placedDecorations'] {
  if (!isRecord(value)) return false;
  return Object.values(value).every((position) => isRecord(position) &&
    typeof position.x === 'number' && Number.isFinite(position.x) && position.x >= 0 && position.x <= 1 &&
    typeof position.y === 'number' && Number.isFinite(position.y) && position.y >= 0 && position.y <= 1
  );
}

function isValidVersionTwoSave(value: unknown): value is UnknownRecord {
  return isRecord(value) && value.schemaVersion === 2 && hasValidBaseFields(value) && isValidInventory(value.inventory);
}

function isValidSave(value: unknown): value is GameSave {
  if (!isRecord(value) || value.schemaVersion !== SAVE_VERSION || !hasValidBaseFields(value)) return false;
  return isValidInventory(value.inventory) && isValidPlacedDecorations(value.placedDecorations);
}

function migrateSave(value: unknown): GameSave | null {
  if (isValidSave(value)) return value;
  // Version 2 introduced mouse-drop inventory. Keep it and initialize the room layout.
  if (isValidVersionTwoSave(value)) {
    return { ...value, schemaVersion: SAVE_VERSION, placedDecorations: {} } as GameSave;
  }
  // Version 1 had no inventory field. Preserve progress and migrate through version 2.
  if (isValidVersionOneSave(value)) {
    return { ...value, schemaVersion: SAVE_VERSION, inventory: {}, placedDecorations: {} } as GameSave;
  }
  return null;
}

/** Loads a validated save and migrates older supported formats without losing progress. */
export function loadSave(storage: StorageLike): GameSave {
  const fallback = createDefaultSave();
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    const migrated = migrateSave(parsed);
    if (!migrated) return fallback;
    const normalized: GameSave = {
      ...fallback,
      ...migrated,
      stats: { ...fallback.stats, ...migrated.stats },
      bowl: { ...fallback.bowl, ...migrated.bowl },
      inventory: { ...migrated.inventory },
      placedDecorations: { ...migrated.placedDecorations },
      selectedTopics: [...migrated.selectedTopics],
      decorations: [...new Set(['woven-rug', ...migrated.decorations])]
    };
    if (migrated.schemaVersion !== (isRecord(parsed) ? parsed.schemaVersion : null)) {
      saveGame(storage, normalized);
    }
    return normalized;
  } catch {
    return fallback;
  }
}

export function saveGame(storage: StorageLike, save: GameSave): boolean {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify({ ...save, schemaVersion: SAVE_VERSION }));
    return true;
  } catch {
    return false;
  }
}

export function resetSave(storage: StorageLike): GameSave {
  storage.removeItem(SAVE_KEY);
  return createDefaultSave();
}

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** The food bowl is emptied on the first load of a new local calendar day. */
export function isBowlFilled(save: GameSave, date = new Date()): boolean {
  return save.bowl.lastFedDate === getLocalDateKey(date);
}
