import { describe, expect, it } from 'vitest';
import { createDefaultSave } from './SaveManager';
import { craftDecoration, getCraftStatus } from './DecorationSystem';
import { DECORATIONS } from '../data/decorations';

describe('Zimmerwerkstatt', () => {
  it('gibt den Startteppich direkt frei', () => {
    const save = createDefaultSave();
    expect(save.decorations).toContain('woven-rug');
    expect(getCraftStatus(save, DECORATIONS['woven-rug']!).owned).toBe(true);
  });

  it('zeigt fehlende Materialien und Gold getrennt an', () => {
    const save = createDefaultSave();
    const status = getCraftStatus(save, DECORATIONS['cat-bed']!);
    expect(status.missingGold).toBe(4);
    expect(status.missingMaterials).toEqual({ 'field-feather': 2, clover: 1 });
    expect(status.canCraft).toBe(false);
  });

  it('stellt Möbel her, zieht Gold und Materialien ab und verändert den Original-Spielstand nicht', () => {
    const save = createDefaultSave();
    save.gold = 30;
    save.inventory['field-feather'] = 3;
    save.inventory.clover = 1;
    const result = craftDecoration(save, 'cat-bed');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.save.gold).toBe(18);
    expect(result.save.decorations).toContain('cat-bed');
    expect(result.save.inventory['field-feather']).toBe(1);
    expect(result.save.inventory.clover).toBe(0);
    expect(save.gold).toBe(30);
  });

  it('verhindert das Herstellen eines bereits vorhandenen Möbelstücks', () => {
    const result = craftDecoration(createDefaultSave(), 'woven-rug');
    expect(result).toEqual({ ok: false, reason: 'owned' });
  });
});
