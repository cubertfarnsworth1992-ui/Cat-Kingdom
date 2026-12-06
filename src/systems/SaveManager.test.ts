import { describe, expect, it } from 'vitest';
import { createDefaultSave, getLocalDateKey, isBowlFilled, loadSave, saveGame } from './SaveManager';

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
    removeItem: (key: string) => { data.delete(key); }
  };
}

describe('Spielstand', () => {
  it('speichert und lädt einen Spielstand', () => {
    const storage = memoryStorage();
    const save = createDefaultSave();
    save.gold = 42;
    save.inventory['field-feather'] = 3;
    expect(saveGame(storage, save)).toBe(true);
    expect(loadSave(storage).gold).toBe(42);
    expect(loadSave(storage).inventory['field-feather']).toBe(3);
  });

  it('fällt bei beschädigten Daten auf einen neuen Spielstand zurück', () => {
    const storage = memoryStorage();
    storage.setItem('cat-kingdom-save', '{ kaputt');
    expect(loadSave(storage).gold).toBe(createDefaultSave().gold);
  });


  it('migriert Spielstände aus Version 1 und behält den bisherigen Fortschritt', () => {
    const storage = memoryStorage();
    const legacy = {
      ...createDefaultSave(),
      schemaVersion: 1,
      gold: 57,
      caughtMice: 12
    } as Record<string, unknown>;
    delete legacy.inventory;
    storage.setItem('cat-kingdom-save', JSON.stringify(legacy));
    const loaded = loadSave(storage);
    expect(loaded.gold).toBe(57);
    expect(loaded.caughtMice).toBe(12);
    expect(loaded.inventory).toEqual({});
    expect(JSON.parse(storage.getItem('cat-kingdom-save') ?? '{}').schemaVersion).toBe(3);
  });

  it('migriert Spielstände aus Version 2 und bewahrt Inventar und Möbelbesitz', () => {
    const storage = memoryStorage();
    const legacy = {
      ...createDefaultSave(),
      schemaVersion: 2,
      gold: 31,
      decorations: ['woven-rug', 'cat-bed'],
      inventory: { 'field-feather': 4 }
    } as Record<string, unknown>;
    delete legacy.placedDecorations;
    storage.setItem('cat-kingdom-save', JSON.stringify(legacy));
    const loaded = loadSave(storage);
    expect(loaded.gold).toBe(31);
    expect(loaded.decorations).toEqual(['woven-rug', 'cat-bed']);
    expect(loaded.inventory['field-feather']).toBe(4);
    expect(loaded.placedDecorations).toEqual({});
    expect(loaded.decorations).toContain('woven-rug');
    expect(JSON.parse(storage.getItem('cat-kingdom-save') ?? '{}').schemaVersion).toBe(3);
  });

  it('speichert platzierte Möbelpositionen dauerhaft', () => {
    const storage = memoryStorage();
    const save = createDefaultSave();
    save.placedDecorations['woven-rug'] = { x: 0.42, y: 0.82 };
    saveGame(storage, save);
    expect(loadSave(storage).placedDecorations['woven-rug']).toEqual({ x: 0.42, y: 0.82 });
  });

  it('erkennt Futter nur am aktuellen lokalen Kalendertag als frisch', () => {
    const save = createDefaultSave();
    const today = new Date(2026, 11, 6, 12, 0, 0);
    save.bowl.lastFedDate = getLocalDateKey(today);
    expect(isBowlFilled(save, today)).toBe(true);
    expect(isBowlFilled(save, new Date(2026, 11, 7, 0, 1, 0))).toBe(false);
  });
});
