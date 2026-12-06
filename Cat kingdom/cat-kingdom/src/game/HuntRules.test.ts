import { describe, expect, it } from 'vitest';
import { catAttackInterval, catDamage, chooseMouseKind, MOUSE_ARCHETYPES, rollMouseDrop } from './HuntRules';

describe('HuntRules', () => {
  it('selects weighted mouse archetypes deterministically at the bucket boundaries', () => {
    expect(chooseMouseKind(() => 0.1)).toBe('scout');
    expect(chooseMouseKind(() => 0.6)).toBe('runner');
    expect(chooseMouseKind(() => 0.95)).toBe('bruiser');
  });

  it('keeps combat damage at least one and scales with strength', () => {
    expect(catDamage(0)).toBe(1);
    expect(catDamage(1.9)).toBe(1);
    expect(catDamage(3)).toBe(3);
  });

  it('makes attack intervals shorter as attack speed increases', () => {
    expect(catAttackInterval(2)).toBeLessThan(catAttackInterval(1));
    expect(catAttackInterval(20)).toBe(180);
  });

  it("rolls collectible drops using each mouse type's drop chance", () => {
    expect(rollMouseDrop('scout', () => 0.1)).toBe('field-feather');
    expect(rollMouseDrop('scout', () => 0.9)).toBeNull();
    expect(rollMouseDrop('runner', () => 0.4)).toBe('clover');
    expect(rollMouseDrop('bruiser', () => 0.7)).toBe('acorn');
  });

  it('defines a distinct reward and difficulty for every mouse type', () => {
    expect(MOUSE_ARCHETYPES.scout.rewardGold).toBe(1);
    expect(MOUSE_ARCHETYPES.runner.health).toBeGreaterThan(MOUSE_ARCHETYPES.scout.health);
    expect(MOUSE_ARCHETYPES.bruiser.aggressive).toBe(true);
    expect(MOUSE_ARCHETYPES.bruiser.rewardGold).toBe(3);
  });
});
