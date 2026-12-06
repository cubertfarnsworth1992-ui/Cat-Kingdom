export type MouseKind = 'scout' | 'runner' | 'bruiser';

export interface MouseArchetype {
  kind: MouseKind;
  name: string;
  spriteKey: string;
  scale: number;
  speed: number;
  health: number;
  rewardGold: number;
  fleeRadius: number;
  fleeMultiplier: number;
  aggressive: boolean;
  attackDamage: number;
  attackCooldown: number;
  attackRange: number;
  noticeRadius: number;
}

export const MOUSE_ARCHETYPES: Record<MouseKind, MouseArchetype> = {
  scout: {
    kind: 'scout', name: 'Feldmaus', spriteKey: 'mouse-scout', scale: 0.37,
    speed: 78, health: 1, rewardGold: 1, fleeRadius: 175, fleeMultiplier: 1.65,
    aggressive: false, attackDamage: 0, attackCooldown: 0, attackRange: 0, noticeRadius: 175
  },
  runner: {
    kind: 'runner', name: 'Wiesenmaus', spriteKey: 'mouse-runner', scale: 0.38,
    speed: 62, health: 2, rewardGold: 2, fleeRadius: 150, fleeMultiplier: 1.42,
    aggressive: false, attackDamage: 0, attackCooldown: 0, attackRange: 0, noticeRadius: 150
  },
  bruiser: {
    kind: 'bruiser', name: 'Kampfmaus', spriteKey: 'mouse-bruiser', scale: 0.42,
    speed: 46, health: 4, rewardGold: 3, fleeRadius: 0, fleeMultiplier: 0,
    aggressive: true, attackDamage: 1, attackCooldown: 1550, attackRange: 68, noticeRadius: 210
  }
};

/** Weighted encounter selection: mostly quick prey, with occasional tougher mice. */
export function chooseMouseKind(random = Math.random): MouseKind {
  const roll = random();
  if (roll < 0.46) return 'scout';
  if (roll < 0.83) return 'runner';
  return 'bruiser';
}

export function catDamage(strength: number): number {
  return Math.max(1, Math.floor(Number.isFinite(strength) ? strength : 1));
}

export function catAttackInterval(attackSpeed: number): number {
  const safeSpeed = Number.isFinite(attackSpeed) ? Math.max(0.1, attackSpeed) : 1;
  return Math.max(180, 850 / safeSpeed);
}


const MOUSE_DROP_CHANCES: Record<MouseKind, { itemId: string; chance: number }> = {
  scout: { itemId: 'field-feather', chance: 0.3 },
  runner: { itemId: 'clover', chance: 0.48 },
  bruiser: { itemId: 'acorn', chance: 0.72 }
};

/** Returns a small park collectible or null when the mouse drops nothing. */
export function rollMouseDrop(kind: MouseKind, random = Math.random): string | null {
  const drop = MOUSE_DROP_CHANCES[kind];
  return random() < drop.chance ? drop.itemId : null;
}
