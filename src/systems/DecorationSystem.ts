import { DECORATIONS, type DecorationDefinition } from '../data/decorations';
import type { GameSave } from '../types/GameTypes';

export interface CraftStatus {
  owned: boolean;
  placed: boolean;
  missingGold: number;
  missingMaterials: Record<string, number>;
  canCraft: boolean;
}

export function getCraftStatus(save: GameSave, item: DecorationDefinition): CraftStatus {
  const owned = save.decorations.includes(item.id);
  const placed = Object.hasOwn(save.placedDecorations, item.id);
  const missingMaterials: Record<string, number> = {};
  for (const [materialId, required] of Object.entries(item.materials)) {
    const missing = Math.max(0, required - (save.inventory[materialId] ?? 0));
    if (missing > 0) missingMaterials[materialId] = missing;
  }
  const missingGold = Math.max(0, item.goldCost - save.gold);
  return {
    owned,
    placed,
    missingGold,
    missingMaterials,
    canCraft: !owned && missingGold === 0 && Object.keys(missingMaterials).length === 0
  };
}

export type CraftResult = { ok: true; save: GameSave } | { ok: false; reason: 'unknown' | 'owned' | 'gold' | 'materials' };

/** Returns an updated save without mutating the caller's object. */
export function craftDecoration(save: GameSave, decorationId: string): CraftResult {
  const item = DECORATIONS[decorationId];
  if (!item) return { ok: false, reason: 'unknown' };
  const status = getCraftStatus(save, item);
  if (status.owned) return { ok: false, reason: 'owned' };
  if (status.missingGold > 0) return { ok: false, reason: 'gold' };
  if (Object.keys(status.missingMaterials).length > 0) return { ok: false, reason: 'materials' };

  const inventory = { ...save.inventory };
  for (const [materialId, required] of Object.entries(item.materials)) {
    inventory[materialId] = (inventory[materialId] ?? 0) - required;
  }
  return {
    ok: true,
    save: {
      ...save,
      gold: save.gold - item.goldCost,
      decorations: [...save.decorations, item.id],
      inventory
    }
  };
}
